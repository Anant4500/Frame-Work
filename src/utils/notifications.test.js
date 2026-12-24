import test from 'node:test'
import assert from 'node:assert/strict'
import {
  describeNotification,
  formatTimeAgo,
  notificationAction,
  notificationFilm,
  splitNotifications,
  updateNotifications,
} from './notifications.js'

const withRole = (type, extra) => ({ type, message: 'Stored message.', application: { role: { role: 'Editor' } }, ...extra })

test('describes each kind of notification in one sentence', () => {
  assert.equal(describeNotification(withRole('APPLICATION_RECEIVED', { actor: { name: 'Dev Nair' } })), 'Dev Nair applied to be your Editor')
  assert.equal(describeNotification(withRole('APPLICATION_ACCEPTED')), 'You’re in as Editor')
  assert.equal(describeNotification(withRole('APPLICATION_REJECTED')), 'You weren’t selected as Editor')
})

test('writes names with a capital and roles without what stands in brackets', () => {
  const n = withRole('APPLICATION_RECEIVED', { actor: { name: ' rushikesh' }, application: { role: { role: 'Director of Photography (DP) / Cinematographer' } } })
  assert.equal(describeNotification(n), 'Rushikesh applied to be your Director of Photography')
})

test('falls back to the stored message when something it needs is gone', () => {
  assert.equal(describeNotification(withRole('APPLICATION_RECEIVED', { actor: null })), 'Stored message.')
  assert.equal(describeNotification({ type: 'APPLICATION_ACCEPTED', application: null, message: 'Stored message.' }), 'Stored message.')
  assert.equal(describeNotification({ type: 'APPLICATION_ACCEPTED', application: { role: null }, message: 'Stored message.' }), 'Stored message.')
  assert.equal(describeNotification({ type: 'GENERAL', message: 'Hello' }), 'Hello')
  assert.equal(describeNotification({ type: 'GENERAL' }), 'Notification')
})

test('says how long ago in words', () => {
  const now = new Date('2026-12-22T12:00:00')
  const ago = (ms) => formatTimeAgo(new Date(now - ms).toISOString(), now)
  const minute = 60000
  assert.equal(ago(10000), 'just now')
  assert.equal(ago(-5000), 'just now')
  assert.equal(ago(minute), '1 minute ago')
  assert.equal(ago(12 * minute), '12 minutes ago')
  assert.equal(ago(3 * 60 * minute), '3 hours ago')
  assert.equal(ago(25 * 60 * minute), 'yesterday')
  assert.equal(ago(4 * 24 * 60 * minute), '4 days ago')
  assert.equal(ago(19 * 24 * 60 * minute), 'Dec 3')
  assert.equal(ago(200 * 24 * 60 * minute), 'Jun 5')
  assert.equal(ago(365 * 24 * 60 * minute), 'Dec 22, 2025')
  assert.equal(formatTimeAgo(null, now), '')
  assert.equal(formatTimeAgo('nonsense', now), '')
})

test('knows the film, also without a name, a poster or a film', () => {
  assert.deepEqual(notificationFilm({ project: { title: ' Joker ', poster_url: 'p.jpg' } }), { title: 'Joker', poster: 'p.jpg' })
  assert.deepEqual(notificationFilm({ project: { title: '  ', poster_url: '' } }), { title: 'Untitled Project', poster: null })
  assert.equal(notificationFilm({ project: null }), null)
})

test('says where the button goes', () => {
  assert.equal(notificationAction({ type: 'APPLICATION_RECEIVED', project_id: 7 }, true), 'See Application')
  assert.equal(notificationAction({ type: 'APPLICATION_ACCEPTED', project_id: 7 }, false), 'Open Project')
  assert.equal(notificationAction({ type: 'APPLICATION_REJECTED', project_id: 7 }, false), 'Open Project')
  assert.equal(notificationAction({ type: 'GENERAL', project_id: 7 }, false), 'Open Project')
  assert.equal(notificationAction({ type: 'APPLICATION_RECEIVED', project_id: null }, true), 'Go to My Projects')
  assert.equal(notificationAction({ type: 'APPLICATION_REJECTED', project_id: null }, false), 'Go to Dashboard')
  assert.equal(notificationAction({ type: 'GENERAL', project_id: null }, false), null)
})

const row = (id, is_read, day) => ({ id, is_read, created_at: `2026-12-${day}T10:00:00Z` })
const brief = (list) => list.map((n) => `${n.id}${n.is_read ? '' : ' unread'}${n.wasNew ? ' new' : ''}`)

test('remembers what was new and what was read a moment ago', () => {
  const first = updateNotifications([], [row('a', false, 20), row('b', true, 21)])
  assert.deepEqual(brief(first), ['b', 'a unread new'])

  // "a" was read here, and the database does not know it yet; "c" has just arrived; "b" was deleted
  const read = first.map((n) => ({ ...n, is_read: true }))
  assert.deepEqual(brief(updateNotifications(read, [row('c', false, 22), row('a', false, 20)])), ['c unread new', 'a new'])
})

test('puts what was new at the top of the page, or else the latest three', () => {
  const ids = ({ top, earlier }) => [top, earlier].map((list) => list.map((n) => n.id).join(''))
  const all = 'abcde'.split('').map((id) => ({ id, wasNew: false }))
  assert.deepEqual(ids(splitNotifications(all)), ['abc', 'de'])
  assert.deepEqual(ids(splitNotifications(all.slice(0, 2))), ['ab', ''])
  assert.deepEqual(ids(splitNotifications(all.map((n) => ({ ...n, wasNew: 'bd'.includes(n.id) })))), ['bd', 'ace'])
  assert.deepEqual(ids(splitNotifications([])), ['', ''])
})
