import test from 'node:test'
import assert from 'node:assert/strict'
import { inOrder, pickTalent, summarizeRoles, upperFirst } from './cardText.js'

const roles = (...names) => names.map((role) => ({ role }))

test('shows two roles and counts the rest', () => {
  assert.deepEqual(summarizeRoles(roles('Co-Producer', 'Line Producer', 'Actor')), { shown: 'Co-Producer, Line Producer', more: 1 })
  assert.deepEqual(summarizeRoles(roles('Actor', 'Editor')), { shown: 'Actor, Editor', more: 0 })
  assert.deepEqual(summarizeRoles(roles('Actor')), { shown: 'Actor', more: 0 })
})

test('shortens long role names, and shows one when two do not fit', () => {
  assert.deepEqual(
    summarizeRoles(roles('Director of Photography (DP) / Cinematographer', 'First Assistant Director (1st AD)', 'Actor')),
    { shown: 'Director of Photography', more: 2 }
  )
  assert.equal(summarizeRoles(roles('Special Effects (SFX) Supervisor')).shown, 'Special Effects Supervisor')
})

test('copes with missing roles', () => {
  for (const none of [null, [], [{ role: null }]]) {
    assert.ok(!summarizeRoles(none).shown)
    assert.equal(summarizeRoles(none).more, 0)
  }
})

test('capitalizes only the first letter', () => {
  assert.equal(upperFirst(' pune '), 'Pune')
  assert.equal(upperFirst('Pune Maharashtra'), 'Pune Maharashtra')
  assert.equal(upperFirst(null), '')
})

test('keeps the chosen order and leaves out what is gone', () => {
  assert.deepEqual(inOrder([{ id: 1 }, { id: 4 }, { id: 9 }], [4, 3, 1]), [{ id: 4 }, { id: 1 }])
  assert.deepEqual(inOrder([], [4]), [])
})

test('picks people with a photo first and nobody twice', () => {
  const people = [
    { id: 1, name: 'Mira', location: 'Pune', profile_photo_url: null },
    { id: 2, name: 'Dev', location: 'Pune', profile_photo_url: null },
    { id: 3, name: 'Mira', location: 'Pune', profile_photo_url: 'mira.jpg' },
    { id: 4, name: 'Mira', location: 'Delhi', profile_photo_url: null },
  ]
  assert.deepEqual(pickTalent(people, 3).map((p) => p.id), [3, 2, 4])
  assert.deepEqual(pickTalent([], 3), [])
})
