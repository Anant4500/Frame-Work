import test from 'node:test'
import assert from 'node:assert/strict'
import {
  aboutLine, filmsCount, filmsTitle, introSizes, isProfileId, isWordy, nameSize, shelfColumns, toPerson, toPublicCredits,
  toPublicFilm,
} from './personPage.js'

const ID = '22222222-2222-4222-8222-222222222222'
const row = (more) => ({ id: ID, name: 'Meera Shah', role: 'COLLABORATOR', bio: null, location: null, experience_level: null, availability: null, profile_photo_url: null, ...more })

test('only a real profile id is looked up', () => {
  assert.equal(isProfileId(ID), true)
  assert.equal(isProfileId(ID.toUpperCase().replace(/2/g, 'A')), true)
  for (const bad of ['a', '', undefined, `${ID}0`, `${ID}'`, '1; drop']) assert.equal(isProfileId(bad), false, String(bad))
})

test('a collaborator, and what is said about them', () => {
  const person = toPerson(row({ name: ' meera Shah ', location: 'mumbai', experience_level: 'Professional', availability: 'Limited Availability', bio: '  Hello\n' }))
  assert.deepEqual(person, { id: ID, role: 'collaborator', name: 'Meera Shah', photo: null, bio: 'Hello', location: 'Mumbai', experience: 'Professional', availability: 'Limited availability' })
  assert.equal(aboutLine(person), 'Professional level, based in Mumbai.')
  assert.equal(aboutLine(toPerson(row({ location: 'Pune' }))), 'Based in Pune.')
  assert.equal(aboutLine(toPerson(row({ experience_level: 'BEGINNER' }))), 'Beginner level.')
  assert.equal(aboutLine(toPerson(row({}))), '')
})

test('a creator does not show experience and availability', () => {
  const person = toPerson(row({ role: 'creator', location: 'Bangalore', experience_level: 'Student', availability: 'Available' }))
  assert.equal(person.role, 'creator')
  assert.equal(person.experience, '')
  assert.equal(person.availability, '')
  assert.equal(aboutLine(person), 'Filmmaker based in Bangalore.')
  assert.equal(aboutLine(toPerson(row({ role: 'CREATOR' }))), '')
  assert.equal(toPerson(row({ name: null })).name, 'Filmmaker')
})

test('long names and introductions get smaller letters', () => {
  assert.deepEqual(['Meera Shah', 'Rushikesh Kulkarni', 'Dnyaneshwar Rao', 'Lakshmi Narasimhan Iyengar', 'Subrahmanyam Venkataraghavan'].map(nameSize), ['large', 'large', 'medium', 'medium', 'small'])
  assert.deepEqual(introSizes('I make films.'), ['large', 'normal', 'small'])
  assert.deepEqual(introSizes('x'.repeat(111)), ['normal', 'small'])
})

test('who needs a wider column', () => {
  const wordy = (more, skills) => isWordy(toPerson(row(more)), skills)
  assert.equal(wordy({ location: 'Mumbai', experience_level: 'Professional' }, ['Acting', 'Editing']), false)
  assert.equal(wordy({}, null), false)
  assert.equal(wordy({ name: 'Subrahmanyam Venkataraghavan' }, []), true)
  assert.equal(wordy({ location: 'x'.repeat(60) }, []), true)
  assert.equal(wordy({}, Array(8).fill('Drone Cinematography')), true)
})

test('what a film of a creator still needs', () => {
  const film = (status, roles) => toPublicFilm({ id: 7, title: ' ', status, location: 'mumbai', poster_url: '', roles: roles?.map(([role, needed, filled]) => ({ role, positions_needed: needed, positions_filled: filled })) })
  assert.deepEqual(film('OPEN', [['Editor', 2, 1], ['Gaffer', 1, 0], ['Actor', 1, 1], ['VFX Artist', 1, 0]]), { id: 7, title: 'Untitled Project', poster: null, note: 'Needs Editor, Gaffer and 1 more', hot: true, facts: 'Open, Mumbai' })
  assert.equal(film('OPEN', [['Director of Photography (DP) / Cinematographer', 1, 0], ['First Assistant Director (1st AD)', 1, 0]]).note, 'Needs Director of Photography and 1 more')
  assert.equal(film('OPEN', [['Editor', 1, 1]]).note, 'Team complete')
  assert.equal(film('OPEN', []).note, undefined)
  assert.equal(film('OPEN').note, undefined)
  assert.equal(film('IN_PRODUCTION', [['Editor', 1, 0]]).note, undefined)
  assert.equal(film('IN_PRODUCTION', []).facts, 'In production, Mumbai')
})

test('credits: one for each film, finished films last', () => {
  const credit = (id, role, status, more) => ({ application_id: id * 10, project_id: id, role_name: role, project_title: `Film ${id}`, project_location: 'pune', project_poster_url: null, project_status: status, ...more })
  const films = toPublicCredits([credit(1, 'Editor', 'COMPLETED'), credit(2, 'Sound Designer', 'OPEN'), credit(1, 'Actor', 'COMPLETED'), credit(3, null, null, { project_title: null, project_location: null })])
  assert.deepEqual(films.map(({ id, note, facts }) => [id, note, facts]), [[2, 'Sound Designer', 'Open, Pune'], [3, 'Collaborator', 'Open'], [1, 'Editor, Actor', 'Completed, Pune']])
  assert.equal(films[1].title, 'Untitled Project')
  assert.deepEqual(toPublicCredits([]), [])
})

test('the shelf and its title', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(shelfColumns), [3, 1, 2, 3, 4, 3, 3, 4, 3, 3, 4])
  assert.equal(filmsTitle({ role: 'creator', name: 'Anant Patil' }), 'Films by Anant Patil')
  assert.equal(filmsTitle({ role: 'collaborator', name: 'Lakshmi Narasimhan Iyengar' }), 'Films with Lakshmi')
  assert.deepEqual([filmsCount('creator', [1]), filmsCount('collaborator', [1, 2]), filmsCount('creator', []), filmsCount('creator', null)], ['1 project', '2 credits', 'None yet', ''])
})
