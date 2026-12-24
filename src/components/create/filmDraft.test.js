import assert from 'node:assert/strict'
import { test } from 'node:test'
import { tidyLocations } from '../project/locationSuggestions.js'
import { shrunkSize } from '../../utils/shrinkPicture.js'
import {
  addNewRole, ALL_ROLES, article, budgetWords, COMMON_ROLES, dayWords, departmentOf, filmLine, findProblems, findRoles,
  NO_FILM, problemSummary, suggestRoles, toNewRoles, toNewRow,
} from './filmDraft.js'
import { moveInGrid } from '../blanks/optionGrid.js'

const FILM = {
  ...NO_FILM,
  title: ' The Train Station ',
  logline: 'Someone is still waiting.',
  description: 'A night guard.\n\nA passenger.',
  genre: 'Horror',
  location: 'Mumbai',
  roles: [{ id: null, name: 'Editor', level: 'Intermediate', needed: 1, filled: 0 }],
}
const film = (part) => ({ ...FILM, ...part })
const fields = (f) => findProblems(f).map((problem) => problem.field)

test('a film with only what is needed can be published', () => {
  assert.deepEqual(findProblems(FILM), [])
})

test('an empty film misses six things, in the order of the page', () => {
  assert.deepEqual(fields(NO_FILM), [
    'film-title', 'film-logline', 'film-description', 'film-genre', 'film-location', 'film-find-role',
  ])
  assert.ok(findProblems(NO_FILM).every((problem) => problem.missing))
})

test('spaces and commas alone fill in nothing', () => {
  assert.deepEqual(fields(film({ title: '  ', description: '\n ', location: ' , ,' })), ['film-title', 'film-description', 'film-location'])
})

test('the last day of shooting can be the first day, and not before it', () => {
  assert.deepEqual(fields(film({ shootStart: '2027-01-12', shootEnd: '2027-01-12' })), [])
  assert.deepEqual(fields(film({ shootStart: '2027-01-12', shootEnd: '2027-01-11' })), ['film-shootEnd'])
  assert.deepEqual(fields(film({ shootEnd: '2027-01-11' })), [])
})

test('a year of two digits is not a year', () => {
  assert.deepEqual(fields(film({ shootStart: '0027-01-12' })), ['film-shootStart'])
  assert.deepEqual(fields(film({ shootStart: '2027-01-12', shootEnd: '0027-01-20' })), ['film-shootEnd'])
})

test('budgets are amounts, and the highest is not less than the lowest', () => {
  assert.deepEqual(fields(film({ budgetMin: '₹1,00,000', budgetMax: '5 00 000' })), [])
  assert.deepEqual(fields(film({ budgetMin: '500', budgetMax: '100' })), ['film-budgetMax'])
  assert.deepEqual(fields(film({ budgetMin: 'a lot', budgetMax: '100' })), ['film-budgetMin'])
  assert.deepEqual(fields(film({ budgetMin: '-5', budgetMax: 'much' })), ['film-budgetMin', 'film-budgetMax'])
  assert.deepEqual(fields(film({ budgetMax: '100' })), [])
})

test('the summary counts and lists what is missing', () => {
  const summary = (part) => problemSummary(findProblems(film(part)))
  assert.equal(
    summary({ title: '', logline: '', location: '' }),
    'Three things are missing before you can publish: a name, one line about the film, and the city.',
  )
  assert.equal(summary({ genre: '', roles: [] }), 'Two things are missing before you can publish: the genre and at least one role.')
  assert.equal(
    summary({ genre: '', budgetMin: '5', budgetMax: '1' }),
    'One thing is missing before you can publish: the genre. Please check the budget.',
  )
  assert.match(problemSummary(findProblems(NO_FILM)), /^Six things are missing/)
})

test('words in the sentence', () => {
  assert.equal(article('Action'), 'an')
  assert.equal(article('Horror'), 'a')
  assert.equal(article(''), 'a')
  assert.equal(dayWords('2027-01-12', new Date(2027, 5, 1)), '12 Jan')
  assert.equal(dayWords('2027-01-02', new Date(2026, 11, 22)), '2 Jan 2027')
  assert.equal(dayWords(''), '')
  assert.equal(budgetWords('500000'), '₹5,00,000')
  assert.equal(budgetWords('₹ 1,00,000'), '₹1,00,000')
  assert.equal(budgetWords(' a lot '), 'a lot')
  assert.equal(budgetWords(''), '')
})

test('places are tidied', () => {
  assert.equal(tidyLocations('mumbai,, wai, '), 'Mumbai, wai')
  assert.equal(tidyLocations(' , '), '')
})

test('every common role is in the full list', () => {
  assert.deepEqual(COMMON_ROLES.filter((name) => !ALL_ROLES.includes(name)), [])
})

test('every role has a short department', () => {
  for (const name of ALL_ROLES) {
    const department = departmentOf(name)
    assert.ok(department && department.length <= 24 && !department.includes('—'), `${name}: ${department}`)
  }
  assert.equal(departmentOf('Editor'), 'Post')
  assert.equal(departmentOf('Gaffer'), 'Lighting')
})

test('suggestions leave out what is added, a search marks it', () => {
  assert.ok(!suggestRoles(FILM).some((role) => role.id === 'Editor'))
  assert.ok(suggestRoles(NO_FILM).some((role) => role.id === 'Editor'))
  const [first, ...rest] = findRoles(FILM, ' EDITOR ')
  assert.deepEqual(first, { id: 'Editor', added: true })
  assert.ok(rest.length > 0 && rest.every((role) => !role.added))
  assert.deepEqual(findRoles(FILM, 'zzzz'), [])
})

test('suggestions run out when every role is added', () => {
  const all = ALL_ROLES.reduce(addNewRole, NO_FILM)
  assert.equal(all.roles.length, new Set(ALL_ROLES).size)
  assert.deepEqual(suggestRoles(all), [])
})

test('a role is only added once, with one place for an Intermediate', () => {
  const added = addNewRole(FILM, 'Gaffer')
  assert.deepEqual(added.roles[1], { id: null, name: 'Gaffer', level: 'Intermediate', needed: 1, filled: 0 })
  assert.equal(addNewRole(added, 'gaffer').roles.length, 2)
})

test('the line at the end', () => {
  assert.equal(filmLine(FILM), 'Horror, Mumbai. Looking for 1 person.')
  assert.equal(filmLine(film({ roles: [{ needed: 2 }, { needed: 2 }] })), 'Horror, Mumbai. Looking for 4 people.')
  assert.equal(filmLine(NO_FILM), '')
  assert.equal(filmLine(film({ genre: '', roles: [] })), 'Mumbai.')
})

test('rows for the database', () => {
  const row = toNewRow(film({ budgetMin: '1,00,000', tags: ['Student Film', 'student film', ' '], language: ' Hindi ' }), 'me')
  assert.deepEqual(row, {
    creator_id: 'me',
    title: 'The Train Station',
    logline: 'Someone is still waiting.',
    description: 'A night guard.\n\nA passenger.',
    genre: 'Horror',
    location: 'Mumbai',
    format: null,
    shoot_start_date: null,
    shoot_end_date: null,
    language: 'Hindi',
    budget_min: 100000,
    budget_max: null,
    budget: null,
    timeline: null,
    target: null,
    tags: ['Student Film'],
    script_visibility: 'ACCEPTED_TEAM',
    status: 'OPEN',
  })
  assert.deepEqual(toNewRoles(FILM, 7), [
    { project_id: 7, role: 'Editor', positions_needed: 1, positions_filled: 0, experience_level: 'Intermediate' },
  ])
})

test('arrow keys in a list of 9 with 3 columns', () => {
  const move = (key, from) => moveInGrid(key, from, 9, 3)
  assert.equal(move('ArrowDown', -1), 0)
  assert.equal(move('ArrowUp', -1), null)
  assert.equal(move('ArrowDown', 1), 4)
  assert.equal(move('ArrowDown', 7), 7)
  assert.equal(move('ArrowUp', 4), 1)
  assert.equal(move('ArrowUp', 1), 1)
  assert.equal(move('ArrowRight', 8), 8)
  assert.equal(move('ArrowLeft', 0), 0)
  assert.equal(move('End', 0), 8)
  assert.equal(move('a', 0), null)
  assert.equal(moveInGrid('ArrowDown', 4, 7, 3), 6) // the last row is shorter
  assert.equal(moveInGrid('ArrowDown', -1, 0, 3), null)
})

test('pictures become as small as a poster needs, and never larger', () => {
  assert.deepEqual(shrunkSize({ width: 4000, height: 6000 }), { width: 1200, height: 1800 })
  assert.deepEqual(shrunkSize({ width: 800, height: 1200 }), { width: 800, height: 1200 })
  assert.deepEqual(shrunkSize({ width: 6000, height: 4000 }), { width: 2400, height: 1600 }) // lying: cut at the sides
  assert.deepEqual(shrunkSize({ width: 9000, height: 100 }), { width: 2400, height: 27 })
})
