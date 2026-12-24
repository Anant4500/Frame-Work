import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { markAllNotificationsRead, markNotificationRead, updateNotifications } from '../utils/notifications'

const COLUMNS = `
  id, project_id, application_id, type, title, message, is_read, created_at,
  actor:profiles!notifications_actor_id_fkey(name),
  project:projects(title, poster_url),
  application:applications(role:project_roles(role))
`

// supabase.channel() returns the existing channel when the name is already taken, even one that is
// closing. Every use needs its own name, or live updates can stop after moving between pages.
let channelCount = 0

/**
 * Someone's notifications, newest first, kept live. Used by the bell and by the Notifications page.
 * @param pageSize - how many to load, and how many more loadOlder() adds
 * @param unreadFirst - load the unread ones before any others, so that none is missing however old it is
 */
export function useNotifications(userId, { pageSize, unreadFirst = false }) {
  const [items, setItems] = useState([])
  const [total, setTotal] = useState(0)
  const [unread, setUnread] = useState(0)
  const [status, setStatus] = useState('loading') // 'loading' | 'ready' | 'error'
  const [markingAll, setMarkingAll] = useState(null) // null | 'busy' | 'failed'
  const [loadingOlder, setLoadingOlder] = useState(null) // the same
  const latestLoad = useRef(0)
  const limit = useRef(pageSize)
  const busy = useRef({ marking: false, loading: false }) // so that impatient clicks count once

  /** Returns whether it worked. What is already on the screen stays there when it did not. */
  const load = useCallback(async () => {
    if (!userId) return false
    const thisLoad = ++latestLoad.current
    setStatus((current) => (current === 'ready' ? current : 'loading'))

    let query = supabase.from('notifications').select(COLUMNS, { count: 'exact' }).eq('user_id', userId)
    if (unreadFirst) query = query.order('is_read', { ascending: true })
    const [list, unreadCount] = await Promise.all([
      query.order('created_at', { ascending: false }).limit(limit.current),
      supabase
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('is_read', false),
    ])
    if (thisLoad !== latestLoad.current) return true // a later one brings everything this one would

    const error = list.error || unreadCount.error
    if (error) {
      console.error('Error fetching notifications:', error)
      setStatus((current) => (current === 'ready' ? current : 'error'))
      return false
    }
    setItems((prev) => updateNotifications(prev, list.data))
    setTotal(list.count ?? list.data.length)
    setUnread(unreadCount.count ?? 0)
    setStatus('ready')
    return true
  }, [userId, unreadFirst])

  useEffect(() => {
    if (!userId) return
    load()

    // Marking everything read sends one event per notification: reload once, after the last one
    let timer
    const reloadSoon = () => {
      clearTimeout(timer)
      timer = setTimeout(load, 250)
    }
    const channel = supabase
      .channel(`notifications-${userId}-${++channelCount}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
        reloadSoon
      )
      .subscribe()

    return () => {
      clearTimeout(timer)
      supabase.removeChannel(channel)
    }
  }, [userId, load])

  const setRead = (id, isRead) => {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: isRead } : n)))
    setUnread((prev) => Math.max(0, prev + (isRead ? -1 : 1)))
  }

  const markRead = async (notification) => {
    if (notification.is_read) return
    setRead(notification.id, true)
    const { success } = await markNotificationRead(supabase, userId, notification.id)
    if (!success) setRead(notification.id, false)
  }

  /** Returns whether it worked */
  const markAllRead = async () => {
    if (busy.current.marking) return false
    busy.current.marking = true
    setMarkingAll('busy')
    const { success } = await markAllNotificationsRead(supabase, userId)
    busy.current.marking = false
    setMarkingAll(success ? null : 'failed')
    if (!success) return false
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })))
    setUnread(0)
    return true
  }

  /** Returns whether it worked */
  const loadOlder = async () => {
    if (busy.current.loading) return false
    busy.current.loading = true
    setLoadingOlder('busy')
    limit.current += pageSize
    const success = await load()
    busy.current.loading = false
    if (!success) limit.current -= pageSize
    setLoadingOlder(success ? null : 'failed')
    return success
  }

  return { items, total, unread, status, markingAll, loadingOlder, reload: load, loadOlder, markRead, markAllRead }
}
