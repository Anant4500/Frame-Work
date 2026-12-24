import { CHAT_MESSAGE_SELECT, CHAT_PAGE_SIZE, chatCursorFilter, fetchChatAfter, formatChatMember, mergeChatMessages } from '../../utils/chatMessages.js'

const SYNC_EVERY = 30000

export const EMPTY_CHAT = {
  status: 'loading', // 'loading' | 'open' | 'closed' (only the team may read it) | 'failed'
  project: null,
  members: [],
  messages: [],
  hasOlder: false,
  older: null, // null | 'busy' | 'failed'
  outbox: [], // your own messages that are not in the chat yet: { id, body, state: 'sending' | 'failed' }
  lost: false, // the chat is open, but new messages may be missing
  retrying: false,
}

// supabase.channel() hands out the old channel while that one is still closing, as when a chat is opened again at once
let closing = Promise.resolve()

function rowsOf({ data, error }) {
  if (error) throw error
  return data
}

/**
 * One visit to the chat of a film: loads it, keeps it live, and sends.
 * @param onChange - gets the whole chat, shaped like EMPTY_CHAT, whenever something in it changes
 */
export function openChatRoom({ supabase, projectId, userId, onChange }) {
  let chat = EMPTY_CHAT
  let active = true
  let channel = null
  let loaded = false // whether the latest messages are there
  let windowStart = null // the message from which on everything is compared again; null for all of them
  let syncing = null
  let syncAgain = false
  let sending = Promise.resolve()

  const update = (changes) => {
    if (!active) return
    chat = { ...chat, ...changes }
    onChange(chat)
  }

  /** Adds messages to the chat. One of your own then leaves the outbox. */
  const receive = (rows, changes) => {
    const messages = mergeChatMessages(chat.messages, rows)
    const arrived = new Set(rows.map((row) => row.id))
    update({ messages, outbox: chat.outbox.filter((item) => !arrived.has(item.id)), ...changes })
  }

  // ---------- reading ----------

  const messageQuery = (options) =>
    supabase.from('project_chat_messages').select(CHAT_MESSAGE_SELECT, options).eq('project_id', projectId)

  /** The newest messages, or those before `cursor` */
  const fetchPageBefore = async (cursor) => {
    let query = messageQuery({ count: 'exact' })
    if (cursor) query = query.or(chatCursorFilter(cursor, 'older'))
    const result = await query.order('created_at', { ascending: false }).order('id', { ascending: false }).limit(CHAT_PAGE_SIZE)
    const rows = rowsOf(result)
    return { rows, hasOlder: result.count > rows.length }
  }

  /** Everything again from the first page on: messages do not always arrive in the order of their times */
  const fetchNewer = async () => {
    const rows = await fetchChatAfter((cursor) => {
      const query = messageQuery()
      return (cursor ? query.or(chatCursorFilter(cursor, 'newer')) : query)
        .order('created_at', { ascending: true })
        .order('id', { ascending: true })
        .limit(CHAT_PAGE_SIZE)
    }, windowStart, () => active)
    return { rows }
  }

  const fetchProject = async () =>
    chat.project ||
    rowsOf(await supabase.from('projects').select('id, title, creator_id, poster_url').eq('id', projectId).maybeSingle())

  const refresh = async () => {
    const [mayRead, project, roster, page] = await Promise.all([
      supabase.rpc('can_access_project_chat', { p_project_id: projectId }).then(rowsOf),
      fetchProject(),
      supabase.rpc('get_project_chat_members', { p_project_id: projectId }).then(rowsOf),
      loaded ? fetchNewer() : fetchPageBefore(null),
    ])
    if (!active) return
    if (mayRead !== true || !project) {
      leave()
      loaded = false
      update({ ...EMPTY_CHAT, status: 'closed' })
      return
    }

    const changes = { status: 'open', project, members: (roster || []).map(formatChatMember), lost: false }
    if (!loaded) {
      loaded = true
      windowStart = page.hasOlder ? page.rows[page.rows.length - 1] : null
      changes.hasOlder = page.hasOlder
    }
    receive(page.rows, changes)
    void join()
  }

  const runSync = async () => {
    while (syncAgain && active) {
      syncAgain = false
      try {
        await refresh()
      } catch (error) {
        console.error('Error loading the team chat:', error)
        if (chat.status === 'open') update({ lost: true })
        else if (chat.status === 'loading') update({ status: 'failed' })
      }
    }
    syncing = null
  }

  /** Brings the chat up to date. Asked for while it is at work, it starts once more afterwards. */
  const sync = () => {
    syncAgain = true
    syncing ??= runSync()
    return syncing
  }

  // ---------- live ----------

  const join = async () => {
    await closing
    if (!active || channel || chat.status !== 'open') return
    channel = supabase
      .channel(`project:${projectId}:chat`, { config: { private: true } })
      .on('broadcast', { event: 'new_message' }, () => void sync())
      .subscribe((status) => {
        if (!channel) return
        if (status === 'SUBSCRIBED') {
          void sync()
          return
        }
        if (status === 'CLOSED') channel = null // for good, so the next sync joins anew; after other errors it comes back by itself
        update({ lost: true })
      })
  }

  const leave = () => {
    if (!channel) return
    const old = channel
    channel = null
    closing = supabase.removeChannel(old).catch(() => {})
  }

  // ---------- sending ----------

  const setState = (id, state) =>
    update({ outbox: chat.outbox.map((item) => (item.id === id ? { ...item, state } : item)) })

  // The message gets its id here, so sending it again after a lost answer cannot put it into the chat twice
  // Goes on after the visit has ended: what somebody sent should arrive, even if they are on another page by now
  const deliver = async ({ id, body }) => {
    const { data, error } = await supabase
      .from('project_chat_messages')
      .insert({ id, project_id: projectId, sender_id: userId, body })
      .select(CHAT_MESSAGE_SELECT)
      .single()
    if (!active) return
    if (data) {
      receive([data])
      return
    }
    const alreadyThere = error?.code === '23505'
    if (!alreadyThere) {
      console.error('Error sending a chat message:', error)
      setState(id, 'failed')
    }
    void sync() // shows it if it did arrive, and closes the chat for somebody who is no longer on the team
  }

  /** One after the other, so that they stand in the chat as they were written */
  const queue = (item) => {
    sending = sending.then(() => deliver(item)).catch((error) => {
      console.error('Error sending a chat message:', error)
      setState(item.id, 'failed')
    })
  }

  const send = (body) => {
    const item = { id: crypto.randomUUID(), body, state: 'sending' }
    update({ outbox: [...chat.outbox, item] })
    queue(item)
  }

  const sendAgain = (id) => {
    const item = chat.outbox.find((one) => one.id === id && one.state === 'failed')
    if (!item) return
    setState(id, 'sending')
    queue(item)
  }

  // ---------- what the buttons do ----------

  const loadOlder = async () => {
    if (chat.older === 'busy' || chat.messages.length === 0) return
    update({ older: 'busy' })
    try {
      const { rows, hasOlder } = await fetchPageBefore(chat.messages[0])
      receive(rows, { older: null, hasOlder })
    } catch (error) {
      console.error('Error loading older chat messages:', error)
      update({ older: 'failed' })
    }
  }

  const retry = async () => {
    if (chat.retrying) return
    update({ retrying: true })
    await sync()
    update({ retrying: false })
  }

  const close = () => {
    active = false
    clearInterval(timer)
    window.removeEventListener('online', sync)
    window.removeEventListener('focus', sync)
    leave()
  }

  const timer = setInterval(sync, SYNC_EVERY)
  window.addEventListener('online', sync)
  window.addEventListener('focus', sync)
  void sync()

  return { send, sendAgain, loadOlder, retry, close }
}
