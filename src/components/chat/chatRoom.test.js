import test from 'node:test'
import assert from 'node:assert/strict'
import { openChatRoom } from './chatRoom.js'

const ME = 'me'
const PROJECT = { id: 31, title: 'Interstellar', creator_id: ME, poster_url: null }
const pause = () => new Promise((resolve) => setTimeout(resolve, 1))
let waiting = 0 // answers that are still on their way

/** Until the chat has nothing left to do */
async function quiet() {
  for (let calm = 0; calm < 3; calm = waiting ? 0 : calm + 1) await pause()
}

/** What comes back from the database, a moment later */
function later(make) {
  waiting += 1
  return new Promise((resolve) => setTimeout(() => {
    waiting -= 1
    resolve(make())
  }, 0))
}
const message = (n, body = `Message ${n}`) => ({
  id: `id-${String(n).padStart(4, '0')}`, project_id: 31, sender_id: 'other', body,
  created_at: new Date(Date.UTC(2026, 11, 1) + n * 1000).toISOString(), sender: null,
})

/** As much of Supabase as the chat uses */
function pretendDatabase(messages) {
  const db = { messages, mayRead: true, offline: false, insertFails: null, inserts: [], channels: 0, joined: [] }
  const answer = (make) => later(() => (db.offline ? { data: null, error: new Error('offline') } : make()))

  const query = () => {
    let rows = null
    let row = null
    let isAscending = true
    let filter = () => true
    const builder = {
      select: () => builder,
      eq: () => builder,
      or: (text) => {
        const [, op, time, id] = text.match(/^created_at\.(lt|gt)\.([^,]+),and\(created_at\.eq\.[^,]+,id\.\w+\.(.+)\)$/)
        const key = (m) => `${m.created_at} ${m.id}`
        filter = (m) => (op === 'lt' ? key(m) < `${time} ${id}` : key(m) > `${time} ${id}`)
        return builder
      },
      order: (column, { ascending }) => {
        isAscending = ascending
        return builder
      },
      limit: (count) => answer(() => {
        rows = db.messages.filter(filter).sort((a, b) => (a.created_at + a.id < b.created_at + b.id ? -1 : 1))
        if (!isAscending) rows.reverse()
        return { data: rows.slice(0, count), count: rows.length, error: null }
      }),
      insert: (values) => {
        row = values
        return builder
      },
      single: () => (db.insertFails === 'breaks' ? Promise.reject(new Error('unexpected')) : answer(() => {
        db.inserts.push(row)
        if (db.insertFails === 'refused') return { data: null, error: { code: '42501' } }
        if (db.messages.some((m) => m.id === row.id)) return { data: null, error: { code: '23505' } }
        const saved = { ...row, created_at: new Date(Date.UTC(2026, 11, 2) + db.messages.length * 1000).toISOString(), sender: null }
        db.messages.push(saved)
        return db.insertFails === 'lost answer' ? { data: null, error: new Error('no answer') } : { data: saved, error: null }
      })),
      maybeSingle: () => answer(() => ({ data: PROJECT, error: null })),
    }
    return builder
  }

  db.supabase = {
    from: query,
    rpc: (name) => answer(() => ({ data: name === 'can_access_project_chat' ? db.mayRead : [{ id: ME, name: 'Anant', is_creator: true, roles: [] }], error: null })),
    channel: () => {
      const channel = {
        on: (type, options, listener) => {
          channel.tell = listener
          return channel
        },
        subscribe: (listener) => {
          channel.status = listener
          db.joined.push(channel)
          void later(() => listener('SUBSCRIBED'))
          return channel
        },
      }
      return channel
    },
    removeChannel: async (channel) => {
      db.joined = db.joined.filter((one) => one !== channel)
      channel.status('CLOSED')
    },
  }
  return db
}

/** Opens a chat, runs `check` on it, and closes it */
async function visit(messages, check, prepare = () => {}) {
  globalThis.window = new EventTarget()
  const errors = console.error
  console.error = () => {}
  const db = pretendDatabase(messages)
  prepare(db)
  const states = []
  const room = openChatRoom({ supabase: db.supabase, projectId: '31', userId: ME, onChange: (chat) => states.push(chat) })
  const now = () => states.at(-1)
  try {
    await quiet()
    await check({ room, db, now, bodies: () => now().messages.map((m) => m.body), states })
  } finally {
    room.close()
    console.error = errors
  }
  return { db, states }
}

const many = (count) => Array.from({ length: count }, (_, i) => message(i + 1))

test('opens with the newest messages, and loads the older ones page by page', async () => {
  await visit(many(120), async ({ room, now, bodies }) => {
    assert.equal(now().status, 'open')
    assert.equal(now().project.title, 'Interstellar')
    assert.deepEqual([bodies().length, bodies()[0], bodies().at(-1), now().hasOlder], [50, 'Message 71', 'Message 120', true])
    await room.loadOlder()
    assert.deepEqual([bodies().length, bodies()[0], now().hasOlder], [100, 'Message 21', true])
    await room.loadOlder()
    assert.deepEqual([bodies().length, bodies()[0], now().hasOlder, now().older], [120, 'Message 1', false, null])
  })
})

test('offers no older messages when there are exactly as many as fit on a page', async () => {
  await visit(many(50), async ({ now, bodies }) => assert.deepEqual([bodies().length, now().hasOlder], [50, false]))
})

test('sends one after the other, each once', async () => {
  await visit(many(2), async ({ room, db, now, bodies }) => {
    for (const body of ['One', 'Two', 'Three']) room.send(body)
    assert.deepEqual(now().outbox.map((item) => [item.body, item.state]), [['One', 'sending'], ['Two', 'sending'], ['Three', 'sending']])
    await quiet()
    assert.deepEqual(bodies().slice(2), ['One', 'Two', 'Three'])
    assert.deepEqual(now().outbox, [])
    assert.deepEqual(Object.keys(db.inserts[0]).sort(), ['body', 'id', 'project_id', 'sender_id'])
  })
})

test('a refused message stays, and can be sent again', async () => {
  await visit(many(2), async ({ room, db, now, bodies }) => {
    db.insertFails = 'refused'
    room.send('Hello')
    await quiet()
    assert.deepEqual(now().outbox.map((item) => item.state), ['failed'])
    db.insertFails = null
    const { id } = now().outbox[0]
    room.sendAgain(id)
    room.sendAgain(id)
    await quiet()
    assert.deepEqual([now().outbox.length, bodies().filter((body) => body === 'Hello').length, db.inserts.length], [0, 1, 2])
  })
})

test('a message that goes wrong in an unexpected way does not hold up the ones after it', async () => {
  await visit(many(2), async ({ room, db, now, bodies }) => {
    db.insertFails = 'breaks'
    room.send('First')
    await quiet()
    assert.deepEqual(now().outbox.map((item) => item.state), ['failed'])
    db.insertFails = null
    room.send('Second')
    await quiet()
    assert.deepEqual([bodies().at(-1), now().outbox.map((item) => item.body)], ['Second', ['First']])
  })
})

test('a message whose answer got lost is not sent twice', async () => {
  await visit(many(2), async ({ room, db, now, bodies }) => {
    db.insertFails = 'lost answer'
    room.send('Hello')
    await quiet()
    assert.deepEqual([now().outbox.length, bodies().filter((body) => body === 'Hello').length], [0, 1])
  })
})

test('what was sent still arrives after leaving the page', async () => {
  const { db } = await visit(many(1), async ({ room }) => {
    room.send('One')
    room.send('Two')
  })
  await quiet()
  assert.deepEqual(db.inserts.map((row) => row.body), ['One', 'Two'])
})

test('shows what others write, also when it arrives out of order', async () => {
  await visit([message(1), message(5)], async ({ db, bodies }) => {
    db.messages.push(message(3))
    db.joined[0].tell()
    await quiet()
    assert.deepEqual(bodies(), ['Message 1', 'Message 3', 'Message 5'])
  })
})

test('says when the connection is lost, and joins again when the channel was closed', async () => {
  await visit(many(2), async ({ db, now, room }) => {
    db.offline = true
    window.dispatchEvent(new Event('focus'))
    await quiet()
    assert.deepEqual([now().status, now().lost, now().messages.length], ['open', true, 2])
    db.offline = false
    await room.retry()
    assert.deepEqual([now().lost, now().retrying], [false, false])
    const [old] = db.joined
    old.status('CLOSED')
    db.joined = []
    assert.equal(now().lost, true)
    await room.retry()
    await quiet()
    assert.equal(db.joined.length, 1)
    assert.notEqual(db.joined[0], old)
    assert.equal(now().lost, false)
  })
})

test('closes for somebody who is no longer on the team, and opens again', async () => {
  await visit(many(2), async ({ db, now }) => {
    db.mayRead = false
    window.dispatchEvent(new Event('focus'))
    await quiet()
    assert.deepEqual([now().status, now().messages.length, now().project, db.joined.length], ['closed', 0, null, 0])
    db.mayRead = true
    window.dispatchEvent(new Event('focus'))
    await quiet()
    assert.deepEqual([now().status, now().messages.length, db.joined.length], ['open', 2, 1])
  })
})

test('a chat that cannot be loaded can be tried again', async () => {
  await visit(many(2), async ({ db, now, room }) => {
    assert.equal(now().status, 'failed')
    db.offline = false
    await room.retry()
    assert.deepEqual([now().status, now().messages.length], ['open', 2])
  }, (db) => {
    db.offline = true
  })
})

test('is silent and leaves the channel once it is closed', async () => {
  const { db, states } = await visit(many(2), async () => {})
  const count = states.length
  window.dispatchEvent(new Event('focus'))
  await quiet()
  assert.deepEqual([states.length, db.joined.length], [count, 0])
})
