import test from 'node:test'
import assert from 'node:assert/strict'
import {
  NO_FILTERS,
  countText,
  formatMonth,
  locationOptions,
  matchesFilters,
  pickedFilters,
  roleChips,
  roleGroups,
  toProject,
} from './exploreFilters.js'

const row = (over = {}) => ({
  id: 1,
  title: 'The Last Call',
  logline: 'A horror short film.',
  genre: 'Thriller',
  location: 'Pune',
  poster_url: 'p.png',
  status: 'OPEN',
  created_at: '2026-09-14T10:00:00Z',
  creator: { name: 'Rushikesh', profile_photo_url: null },
  roles: [{ role: 'Actor' }, { role: 'Director of Photography (DP) / Cinematographer' }],
  ...over,
})
const filters = (over) => ({ ...NO_FILTERS, ...over })

test('reads a database row', () => {
  const p = toProject(row({ status: 'IN_PRODUCTION', location: ' pune ' }))
  assert.equal(p.status, 'In Production')
  assert.equal(p.location, 'Pune')
  assert.deepEqual(p.creator, { name: 'Rushikesh', photo: null })
  assert.deepEqual(p.roles, ['Actor', 'Director of Photography (DP) / Cinematographer'])
})

test('fills in what is missing', () => {
  const p = toProject(row({ title: '  ', logline: null, genre: null, location: null, poster_url: null, creator: null, roles: null, status: null }))
  assert.equal(p.title, 'Untitled Project')
  assert.equal(p.genre, '')
  assert.equal(p.location, 'Remote')
  assert.equal(p.poster, null)
  assert.equal(p.creator, null)
  assert.deepEqual(p.roles, [])
  assert.equal(p.status, 'Open')
})

test('location choices: split, one per place, capitalized, sorted', () => {
  const list = ['Pune', 'pune, maharashtra', 'Mumbai'].map((location) => toProject(row({ location })))
  assert.deepEqual(locationOptions(list), ['Maharashtra', 'Mumbai', 'Pune'])
  assert.ok(locationOptions([]).includes('Mumbai'))
})

test('search looks at title, story, genre, place and roles, ignoring case', () => {
  const p = toProject(row())
  for (const q of ['last call', 'HORROR SHORT', 'thriller', 'pune', 'photography']) assert.ok(matchesFilters(p, filters({ q })), q)
  assert.ok(!matchesFilters(p, filters({ q: 'comedy' })))
  assert.ok(matchesFilters(p, filters({ q: '   ' })))
})

test('each filter: any picked value matches, all filters must match', () => {
  const p = toProject(row({ location: 'Pune, Maharashtra' }))
  assert.ok(matchesFilters(p, filters({ loc: ['Maharashtra'] })))
  assert.ok(matchesFilters(p, filters({ loc: ['Mumbai', 'Pune'] })))
  assert.ok(!matchesFilters(p, filters({ loc: ['Mumbai'] })))
  assert.ok(matchesFilters(p, filters({ genre: ['Drama', 'Thriller'] })))
  assert.ok(!matchesFilters(p, filters({ genre: ['Drama'] })))
  assert.ok(matchesFilters(p, filters({ status: ['Open'] })))
  assert.ok(!matchesFilters(p, filters({ status: ['Closed'] })))
  assert.ok(matchesFilters(p, filters({ role: ['Director of Photography (DP) / Cinematographer'] })))
  assert.ok(!matchesFilters(p, filters({ role: ['Editor'] })))
  assert.ok(!matchesFilters(p, filters({ genre: ['Thriller'], status: ['Closed'] })))
})

test('a project with no genre matches no genre filter', () => {
  assert.ok(!matchesFilters(toProject(row({ genre: null })), filters({ genre: ['Drama'] })))
})

test('role filter uses the catalogue name of a role', () => {
  const p = toProject(row({ roles: [{ role: 'VFX Artist' }] }))
  assert.ok(matchesFilters(p, filters({ role: ['Compositor / VFX Artist'] })))
})

test('roles list: grouped by department with short group names, searchable by other names', () => {
  const list = [toProject(row()), toProject(row({ roles: [{ role: 'Dolly Grip' }, { role: 'Odd Job' }, { role: 'Actor' }] }))]
  const groups = roleGroups(list)
  assert.deepEqual(groups.map((g) => g.name), ['Camera', 'Grip & Electric', 'Cast & Performance', 'Other Roles'])
  assert.deepEqual(groups.find((g) => g.name === 'Cast & Performance').roles, ['Actor'])
  assert.deepEqual(roleGroups(list, 'dop').map((g) => g.roles).flat(), ['Director of Photography (DP) / Cinematographer'])
  assert.deepEqual(roleGroups(list, 'nothing like this'), [])
})

test('picked filters in menu order', () => {
  assert.deepEqual(pickedFilters(filters({ status: ['Open'], loc: ['Pune'], role: ['Actor'] })), [
    { key: 'loc', name: 'Pune' },
    { key: 'role', name: 'Actor' },
    { key: 'status', name: 'Open' },
  ])
})

test('card roles: two when they fit, and how many more', () => {
  assert.deepEqual(roleChips(['Co-Producer', 'Line Producer', 'Actor']), {
    first: 'Co-Producer', second: 'Line Producer', mid: true, more: 1, moreAfterFirst: 2, all: ['Co-Producer', 'Line Producer', 'Actor'],
  })
  const long = roleChips(['Director of Photography (DP) / Cinematographer', 'First Assistant Director (1st AD)', 'Editor'])
  assert.equal(long.first, 'Director of Photography')
  assert.equal(long.second, '')
  assert.equal(long.more, 2)
  assert.equal(roleChips(['Actor', 'Editor']).mid, false)
  assert.equal(roleChips(['Actor']).more, 0)
  assert.equal(roleChips([]).first, '')
})

test('dates and counts', () => {
  assert.match(formatMonth('2026-09-14T10:00:00Z'), /^Sep(t)? 2026$/)
  assert.equal(formatMonth(null), '')
  assert.equal(formatMonth('not a date'), '')
  assert.equal(countText(1), '1 project')
  assert.equal(countText(6), '6 projects')
  assert.equal(countText(0), '0 projects')
})
