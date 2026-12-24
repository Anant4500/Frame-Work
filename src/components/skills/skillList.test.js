import assert from 'node:assert/strict'
import { test } from 'node:test'
import { EVERY_SKILL, findSkills, skillGroups, unknownSkills } from './skillList.js'

const look = (more) => findSkills({ role: 'collaborator', first: [], group: EVERY_SKILL, search: '', ...more })

test('a department, or a search through all of them', () => {
  assert.ok(look({ group: 'Sound' }).includes('Foley'))
  assert.ok(!look({ group: 'Sound' }).includes('Acting'))
  assert.deepEqual(look({ group: 'Sound', search: ' FOLEY ' }), ['Foley'])
  assert.deepEqual(look({ search: 'zzz' }), [])
  assert.ok(skillGroups('collaborator').includes('Sound'))
})

test('creators have one short list', () => {
  assert.deepEqual(skillGroups('creator'), [])
  assert.equal(findSkills({ role: 'creator', first: ['Direction'], group: EVERY_SKILL, search: '' }).length, 12)
})

test('some stand before the others, and none twice', () => {
  const list = look({ first: ['Foley', 'Puppets', 'Foley'] })
  assert.deepEqual(list.slice(0, 2), ['Foley', 'Puppets'])
  assert.equal(new Set(list).size, list.length)
  assert.deepEqual(look({ first: ['Foley'], group: 'Direction' })[0], 'Assistant Direction')
})

test('skills that are not offered any more', () => {
  assert.deepEqual(unknownSkills('collaborator', ['Foley', 'Puppets']), ['Puppets'])
  assert.deepEqual(unknownSkills('creator', ['Foley', 'Direction']), ['Foley'])
})
