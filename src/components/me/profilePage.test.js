import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ONE_PLACE, SEVERAL_PLACES } from '../project/locationSuggestions.js'
import {
  accountText, changedFields, changesText, findProblem, toCredit, toOwnFilm, toProfile,
} from './profilePage.js'

const user = { name: 'Meera Shah', bio: 'I edit.', location: 'Pune', skills: ['Foley', 'Music'], avatar: null, resumeUrl: '' }
const saved = toProfile(user)

test('an account without details becomes a profile with empty texts', () => {
  const profile = toProfile({ name: 'A' })
  assert.deepEqual(profile, {
    name: 'A', experience: '', location: '', availability: '', bio: '', phone: '', skills: [], photo: '', resume: '',
  })
})

test('only what is really different counts as changed, in the order of the page', () => {
  const file = { name: 'cv.pdf' }
  assert.deepEqual(changedFields(saved, {}), [])
  assert.deepEqual(changedFields(saved, { name: ' Meera Shah ', skills: ['Music', 'Foley'], bio: 'I edit.' }), [])
  assert.deepEqual(changedFields(saved, { resume: file, phone: '1', name: 'Meera' }), ['name', 'phone', 'resume'])
  assert.deepEqual(changedFields(saved, { skills: ['Foley'] }), ['skills'])
  assert.deepEqual(changedFields(saved, { skills: ['Foley', 'Acting'] }), ['skills'])
})

test('the bar names up to three changes', () => {
  assert.equal(changesText(['skills']), 'You changed your skills')
  assert.equal(changesText(['photo', 'name']), 'You changed your photo and name')
  assert.equal(changesText(['name', 'location', 'phone']), 'You changed your name, city and phone number')
  assert.equal(changesText(['name', 'location', 'bio', 'phone']), 'You changed 4 things')
})

test('a name is needed, and the limits hold for what is changed', () => {
  assert.equal(findProblem(saved, ['bio'], 'creator'), null)
  assert.equal(findProblem({ ...saved, name: '  ' }, ['name'], 'creator').field, 'name')
  assert.equal(findProblem({ ...saved, bio: 'x'.repeat(1501) }, ['bio'], 'creator').field, 'bio')
  const six = { ...saved, skills: ['a', 'b', 'c', 'd', 'e', 'f'] }
  assert.equal(findProblem(six, ['skills'], 'creator').field, 'skills')
  assert.equal(findProblem(six, ['skills'], 'collaborator'), null)
  assert.equal(findProblem(six, ['name'], 'creator'), null)
})

test('the account line', () => {
  assert.equal(accountText('creator', '2026-12-04T08:00:00Z'), 'Creator since December 2026')
  assert.equal(accountText('collaborator', null), 'Collaborator')
  assert.equal(accountText('collaborator', 'never'), 'Collaborator')
})

test('what stands under a creator’s own film', () => {
  const film = (status, ...roles) => toOwnFilm({
    id: 1, title: ' Joker ', status, location: 'pune',
    roles: roles.map(([needed, filled]) => ({ positions_needed: needed, positions_filled: filled })),
  })
  assert.deepEqual(film('OPEN', [2, 1], [1, 0]), {
    id: 1, title: 'Joker', poster: null, note: 'Needs 2 more people', hot: true, facts: 'Open, Pune',
  })
  assert.equal(film('OPEN', [1, 0]).note, 'Needs 1 more person')
  assert.equal(film('OPEN', [1, 1]).note, 'Team complete')
  assert.equal(film('OPEN').note, 'No roles added yet')
  assert.deepEqual([film('COMPLETED', [3, 1]).note, film('COMPLETED', [3, 1]).hot], ['1 of 3 filled', undefined])
  assert.equal(toOwnFilm({ id: 2, status: 'IN_PRODUCTION' }).facts, 'In production')
  assert.equal(toOwnFilm({ id: 2, status: 'IN_PRODUCTION' }).title, 'Untitled Project')
})

test('a credit shows the role', () => {
  const credit = toCredit({ id: 3, title: 'Joker', poster: null, role: 'Editor', status: 'Open', location: '' })
  assert.deepEqual([credit.note, credit.hot, credit.facts], ['Editor', true, 'Open'])
})

test('somebody lives in one place, and a comma belongs to its name', () => {
  assert.ok(!ONE_PLACE.suggest('Mumbai', false).includes('Mumbai'))
  assert.equal(ONE_PLACE.suggest('Mumbai', false).length, 13)
  assert.deepEqual(ONE_PLACE.suggest('pu', true), ['Pune', 'Jaipur'])
  assert.equal(ONE_PLACE.suggest('b', true)[0], 'Bangalore')
  assert.equal(ONE_PLACE.pick('Mumbai, India', 'Goa'), 'Goa')
  assert.equal(ONE_PLACE.tidy(' goa '), 'Goa')
  assert.equal(ONE_PLACE.tidy('Mumbai, India'), 'Mumbai, India')
  assert.match(ONE_PLACE.note('Nashik'), /“Nashik” is not in our list/)
  assert.equal(ONE_PLACE.note(''), '')
  assert.equal(SEVERAL_PLACES.pick('Goa, pu', 'Pune'), 'Goa, Pune')
})
