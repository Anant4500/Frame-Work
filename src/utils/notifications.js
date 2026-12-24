/**
 * Shared Notification utilities for FrameWork
 */
import { shortRole, upperFirst } from '../components/home/cardText.js'

function getNotificationTitle(n) {
  if (n.title) return n.title
  switch (n.type) {
    case 'APPLICATION_RECEIVED':
      return 'New application'
    case 'APPLICATION_ACCEPTED':
      return 'Application accepted'
    case 'APPLICATION_REJECTED':
      return 'Application closed'
    default:
      return 'Notification'
  }
}

export function getNotificationDestination(n) {
  if (!n) return null
  switch (n.type) {
    case 'APPLICATION_RECEIVED':
      return n.project_id ? `/project/${n.project_id}?tab=applications` : '/my-projects'
    case 'APPLICATION_ACCEPTED':
    case 'APPLICATION_REJECTED':
      return n.project_id ? `/project/${n.project_id}` : '/my-projects'
    case 'GENERAL':
    default:
      return n.project_id ? `/project/${n.project_id}` : null
  }
}

/**
 * One plain sentence for a notification, built from its joined actor, role and project.
 * Falls back to the stored message when a joined record is gone or the type has no template.
 */
export function describeNotification(n) {
  const role = shortRole(n.application?.role?.role || '')
  const name = upperFirst(n.actor?.name)
  switch (n.type) {
    case 'APPLICATION_RECEIVED':
      if (name && role) return `${name} applied to be your ${role}`
      break
    case 'APPLICATION_ACCEPTED':
      if (role) return `You’re in as ${role}`
      break
    case 'APPLICATION_REJECTED':
      if (role) return `You weren’t selected as ${role}`
      break
  }
  return n.message || getNotificationTitle(n)
}

/** The film it is about: its name and poster. Null when there is none, or when the film was deleted. */
export function notificationFilm(n) {
  return n.project ? { title: n.project.title?.trim() || 'Untitled Project', poster: n.project.poster_url || null } : null
}

/** What the button that opens it says, or null when it leads nowhere */
export function notificationAction(n, isCreator) {
  if (!getNotificationDestination(n)) return null
  if (!n.project_id) return isCreator ? 'Go to My Projects' : 'Go to Dashboard'
  return n.type === 'APPLICATION_RECEIVED' ? 'See Application' : 'Open Project'
}

/** "just now", "12 minutes ago", "yesterday", "4 days ago", then "Dec 3", and with the year when it is almost a year ago */
export function formatTimeAgo(timestamp, now = new Date()) {
  const date = new Date(timestamp)
  if (!timestamp || isNaN(date)) return ''
  const minutes = Math.floor((now - date) / 60000)
  if (minutes < 1) return 'just now'
  const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
  if (minutes < 60) return relative.format(-minutes, 'minute')
  if (minutes < 60 * 24) return relative.format(-Math.floor(minutes / 60), 'hour')
  const days = Math.floor(minutes / (60 * 24))
  if (days < 7) return relative.format(-days, 'day')
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: days > 300 ? 'numeric' : undefined })
}

const newestFirst = (a, b) =>
  new Date(b.created_at || 0) - new Date(a.created_at || 0) || String(b.id).localeCompare(String(a.id))

/**
 * The rows that were just loaded, newest first, with what this visit already knows about them:
 * is_read stays true when it was read a moment ago, and `wasNew` tells whether it was new when it was first seen.
 */
export function updateNotifications(known, rows) {
  const before = new Map(known.map((n) => [n.id, n]))
  return rows.map((row) => {
    const seen = before.get(row.id)
    return { ...row, is_read: row.is_read || Boolean(seen?.is_read), wasNew: seen ? seen.wasNew : !row.is_read }
  }).sort(newestFirst)
}

/** How many already read ones stand at the top of the page when nothing is new */
const LATEST = 3

/**
 * Divides the Notifications page. `top`: the ones that were new when this visit first saw them, so that nothing moves
 * away while it is being read, or the latest few when nothing was. `earlier`: all the others.
 */
export function splitNotifications(items) {
  const wereNew = items.filter((n) => n.wasNew)
  if (wereNew.length > 0) return { top: wereNew, earlier: items.filter((n) => !n.wasNew) }
  return { top: items.slice(0, LATEST), earlier: items.slice(LATEST) }
}

/**
 * Marks a single notification as read in Supabase with explicit user ownership scoping
 */
export async function markNotificationRead(supabase, userId, notificationId) {
  if (!supabase || !userId || !notificationId) return { success: false }
  try {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', notificationId)
      .eq('user_id', userId)

    if (error) {
      console.error('Error marking notification read:', error)
      return { success: false, error }
    }
    return { success: true }
  } catch (err) {
    console.error('Unexpected error marking notification read:', err)
    return { success: false, error: err }
  }
}

/**
 * Marks all unread notifications for a user as read in Supabase with user scoping
 */
export async function markAllNotificationsRead(supabase, userId) {
  if (!supabase || !userId) return { success: false }
  try {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', userId)
      .eq('is_read', false)

    if (error) {
      console.error('Error marking all notifications read:', error)
      return { success: false, error }
    }
    return { success: true }
  } catch (err) {
    console.error('Unexpected error marking all notifications read:', err)
    return { success: false, error: err }
  }
}
