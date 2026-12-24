import test from 'node:test'
import assert from 'node:assert/strict'
import { dayName, faceColour, findPeople, formatTime, lettersLeft, rolesText, shortestRole, toRows } from './chatPage.js'

const DP = 'Director of Photography (DP) / Cinematographer'
const NOW = new Date(2026, 11, 23, 12, 0)
const at = (day, hour, minute = 0) => new Date(2026, 11, day, hour, minute).toISOString()
const plain = (text) => text.replace(/\s/g, ' ')
const CREW = [
  { id: 'a', name: 'anant Patil', avatar: null, roles: ['Creator', 'Editor'] },
  { id: 'b', name: 'Aditi Kulkarni', avatar: 'aditi.jpg', roles: [DP] },
]

test('says how many letters are left only near the end', () => {
  assert.equal(lettersLeft(''), null)
  assert.equal(lettersLeft('a'.repeat(1800)), null)
  assert.equal(lettersLeft('a'.repeat(1801)), '199 letters left')
  assert.equal(lettersLeft('a'.repeat(1999)), '1 letter left')
  assert.equal(lettersLeft('a'.repeat(2000)), '0 letters left')
})

test('roles, long and short', () => {
  assert.equal(rolesText(CREW[0]), 'Creator, Editor')
  assert.equal(rolesText(CREW[1]), 'Director of Photography')
  assert.equal(shortestRole(DP), 'DP')
  assert.equal(shortestRole('First Assistant Director (1st AD)'), '1st AD')
  assert.equal(shortestRole('Editor'), 'Editor')
})

test('finds people by name and by role', () => {
  const found = (search) => findPeople(CREW, search).map((member) => member.id).join('')
  assert.equal(found(''), 'ab')
  assert.equal(found('   '), 'ab')
  assert.equal(found(' ADITI '), 'b')
  assert.equal(found('edit'), 'a')
  assert.equal(found('cinematographer'), 'b')
  assert.equal(found('('), 'b')
  assert.equal(found('nobody'), '')
})

test('days and times', () => {
  assert.equal(plain(formatTime(at(22, 9, 5))), '9:05 AM')
  assert.equal(plain(formatTime(at(22, 0, 0))), '12:00 AM')
  assert.equal(dayName(at(23, 0), NOW), 'Today')
  assert.equal(dayName(at(22, 23, 59), NOW), 'Yesterday')
  assert.equal(dayName(at(21, 23, 59), NOW), '21 December')
  assert.equal(dayName(new Date(2025, 11, 23, 12).toISOString(), NOW), '23 December 2025')
  assert.equal(dayName(new Date(2025, 11, 31, 23).toISOString(), new Date(2026, 0, 1, 8)), 'Yesterday')
})

test('a line with the day stands above its first message only', () => {
  const message = (id, created_at) => ({ id, body: id, created_at, sender_id: 'a', sender: { name: 'Anant Patil' } })
  const rows = toRows([message('1', at(21, 9)), message('2', at(21, 23)), message('3', at(22, 1)), message('4', at(23, 1))], CREW, 'a', NOW)
  assert.deepEqual(rows.map((row) => row.newDay), ['21 December', null, 'Yesterday', 'Today'])
})

test('who wrote a message', () => {
  const row = (sender_id, sender) => toRows([{ id: 'm', body: 'Hi', created_at: at(23, 9), sender_id, sender }], CREW, 'a', NOW)[0]
  const own = row('a', { name: 'anant Patil', profile_photo_url: null })
  assert.deepEqual([own.isMine, own.name, own.role, own.photo, own.colour], [true, 'Anant Patil', 'Creator', null, faceColour(0)])
  const other = row('b', { name: 'Aditi Kulkarni', profile_photo_url: null })
  assert.deepEqual([other.isMine, other.role, other.photo, other.colour], [false, DP, 'aditi.jpg', faceColour(1)])
  const left = row('c', { name: 'Dev Nair', profile_photo_url: 'dev.jpg' })
  assert.deepEqual([left.name, left.role, left.photo], ['Dev Nair', null, 'dev.jpg'])
  assert.equal(row('c', null).name, 'Someone')
  assert.equal(row('c', { name: '  ' }).name, 'Someone')
  assert.notEqual(faceColour(-1), faceColour(0))
  assert.equal(faceColour(5), faceColour(0))
})
