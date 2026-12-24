import assert from 'node:assert/strict'
import test from 'node:test'
import {
  applicationsByAnswer, filmLines, filmStage, formatDay, joinedFilms, openApplications, toFilms, toOwnApplication, waitingTitle,
} from './minePage.js'

const role = (id, name, needed, filled) => ({ id, role: name, positions_needed: needed, positions_filled: filled })
const application = (id, projectId, person, status, day, extra) => ({
  id,
  project_id: projectId,
  project_role_id: 1,
  applicant_id: person,
  status,
  created_at: `2026-12-${day}T06:00:00Z`,
  applicant: { id: person, name: person },
  role: { role: 'Editor' },
  ...extra,
})
const project = (id, status, roles, extra) => ({ id, title: `Film ${id}`, status, roles, ...extra })

test('each film gets its own applications', () => {
  const films = toFilms(
    [project(1, 'OPEN', []), project(2, 'OPEN', null, { title: '  ' })],
    [application(10, 1, 'meera', 'PENDING', 10), application(11, 2, 'kabir', 'PENDING', 11), application(12, 9, 'dev', 'PENDING', 12)],
  )
  assert.deepEqual(films.map((film) => film.applicants.map((a) => a.id)), [[10], [11]])
  assert.equal(films[1].title, 'Untitled Project')
  assert.deepEqual(films[1].rawRoles, [])
})

test('applications that could not be loaded are not the same as none', () => {
  const [film] = toFilms([project(1, 'OPEN', [role(1, 'Editor', 2, 1)])], null)
  assert.equal(film.applicants, null)
  assert.deepEqual(filmLines(film), { status: 'Open', filled: '1 of 2 filled', note: '', hot: false })
})

test('the lines under a film say what matters most', () => {
  const lines = (status, roles, applications = []) => filmLines(toFilms([project(1, status, roles)], applications)[0])
  const halfFull = [role(1, 'Editor', 2, 1), role(2, 'Actor', 1, 0)]

  assert.deepEqual(lines('OPEN', halfFull), { status: 'Open', filled: '1 of 3 filled', note: 'No new applications', hot: false })
  assert.equal(lines('OPEN', []).note, 'No roles added yet')
  assert.equal(lines('OPEN', []).filled, '')
  assert.equal(lines('IN_PRODUCTION', [role(1, 'Editor', 1, 1)]).note, 'Team complete')
  assert.equal(lines('IN_PRODUCTION', [role(1, 'Editor', 1, 1)]).status, 'In production')
  assert.equal(lines('CLOSED', halfFull).note, 'Applications closed')

  const waiting = [application(10, 1, 'meera', 'PENDING', 10), application(11, 1, 'meera', 'PENDING', 11), application(12, 1, 'dev', 'REJECTED', 12)]
  assert.deepEqual([lines('OPEN', halfFull, waiting).note, lines('OPEN', halfFull, waiting).hot], ['1 person wants to join', true])
  assert.equal(lines('OPEN', halfFull, [...waiting, application(13, 1, 'kabir', 'PENDING', 13)]).note, '2 people want to join')
})

test('people of all films are put together, newest first', () => {
  const films = toFilms(
    [project(1, 'OPEN', []), project(2, 'OPEN', [])],
    [application(10, 1, 'meera', 'PENDING', 10), application(11, 2, 'kabir', 'PENDING', 12), application(12, 1, 'dev', 'ACCEPTED', 11)],
  )
  const { waiting, past } = applicationsByAnswer(films)
  assert.deepEqual(waiting.map((entry) => [entry.film.id, entry.application.id]), [[2, 11], [1, 10]])
  assert.deepEqual(past.map((entry) => entry.application.id), [12])
  assert.equal(waitingTitle(waiting, 2), '2 people want to join your films')
  assert.equal(waitingTitle(waiting.slice(1), 1), '1 person wants to join your film')
  assert.equal(waitingTitle([], 2), 'No new applications')
  assert.deepEqual(applicationsByAnswer(toFilms([project(1, 'OPEN', [])], null)), { waiting: [], past: [] })
})

test('your own application survives a removed role, film or creator', () => {
  const { role: name, status, film } = toOwnApplication({ id: 1, project_id: 7, status: null, role: null, project: null })
  assert.deepEqual([name, status, film.id, film.title, film.creatorName, film.creatorId], ['Collaborator', 'pending', 7, 'Untitled Project', 'FrameWork creator', null])
})

const own = (id, filmId, roleName, status, day, filmStatus = 'OPEN') => toOwnApplication({
  ...application(id, filmId, 'me', status, day),
  role: { role: roleName },
  project: project(filmId, filmStatus, [], { creator: { id: 'c', name: 'rushikesh' }, location: 'pune' }),
})

test('a film you joined twice is shown once, and finished films come last', () => {
  const films = joinedFilms([
    own(1, 1, 'Editor', 'ACCEPTED', 10),
    own(2, 2, 'Actor', 'ACCEPTED', 14, 'COMPLETED'),
    own(3, 1, 'Director of Photography (DP) / Cinematographer', 'ACCEPTED', 12),
    own(4, 3, 'Gaffer', 'PENDING', 15),
    own(5, 1, 'Editor', 'ACCEPTED', '09'),
  ])
  assert.deepEqual(films.map((film) => [film.id, film.role]), [[1, 'Director of Photography, Editor'], [2, 'Actor']])
  assert.deepEqual([films[0].creatorName, films[0].location], ['Rushikesh', 'Pune'])
})

test('applications still waiting come before the answered ones', () => {
  const list = openApplications([
    own(1, 1, 'Editor', 'REJECTED', 20),
    own(2, 2, 'Actor', 'PENDING', 10),
    own(3, 3, 'Gaffer', 'ACCEPTED', 21),
    own(4, 4, 'Actor', 'PENDING', 12),
    own(5, 5, 'Actor', 'WITHDRAWN', 22),
  ])
  assert.deepEqual(list.map((a) => a.id), [4, 2, 5, 1])
})

test('what a film is doing now', () => {
  const stages = ['OPEN', 'IN_PRODUCTION', 'COMPLETED', 'CLOSED'].map((status) => filmStage(toFilms([project(1, status, [])], [])[0]))
  assert.deepEqual(stages, ['Still recruiting', 'In production', 'Completed', 'Closed'])
})

test('days are short, and have a year only when it is another one', () => {
  const now = new Date('2026-12-21T12:00:00Z')
  assert.equal(formatDay('2026-12-19T12:00:00Z', 'short', now), '19 Dec')
  assert.equal(formatDay('2026-12-19T12:00:00Z', 'long', now), '19 December')
  assert.equal(formatDay('2025-03-02T12:00:00Z', 'long', now), '2 March 2025')
  assert.equal(formatDay(null), '')
  assert.equal(formatDay('nonsense'), '')
})
