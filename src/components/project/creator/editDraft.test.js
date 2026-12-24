import test from 'node:test'
import assert from 'node:assert/strict'
import { suggestLocations, unknownPlace, withLocation } from '../locationSuggestions.js'
import {
  addRole,
  addTypedTag,
  changeRole,
  checkDraft,
  hasRole,
  limitStory,
  oldBudget,
  posterProblem,
  posterStoragePath,
  removeRole,
  roleChanges,
  scriptProblem,
  storyLetters,
  toDraft,
  toProjectRow,
} from './editDraft.js'

const project = (extra) => ({
  title: 'Interstellar', logline: 'Space.', description: 'A long trip.', genre: 'Sci-Fi', location: 'Mumbai', format: null,
  shoot_start_date: null, shoot_end_date: null, language: null, budget_min: null, budget_max: null, budget: 200000, target: null, tags: ['Night'],
  script_visibility: 'PUBLIC',
  rawRoles: [
    { id: 1, role: 'Editor', positions_needed: 2, positions_filled: 1, experience_level: 'Student' },
    { id: 2, role: 'Actor', positions_needed: 1, positions_filled: 0, experience_level: null },
  ],
  applicants: [],
  ...extra,
})
const file = (name, type, mb = 1) => ({ name, type, size: mb * 1024 * 1024 })

test('a draft that is not changed saves the same project', () => {
  const row = toProjectRow(toDraft(project()), project())
  assert.deepEqual(row, {
    title: 'Interstellar', logline: 'Space.', description: 'A long trip.', genre: 'Sci-Fi', location: 'Mumbai', format: null, shoot_start_date: null, shoot_end_date: null,
    language: null, budget_min: null, budget_max: null, budget: 200000, target: null, tags: ['Night'], script_visibility: 'PUBLIC',
  })
  assert.deepEqual(roleChanges(toDraft(project()), project()), { removed: [], changed: [], added: [] })
})

test('the old single budget stays until it is cleared or replaced by a range', () => {
  const draft = toDraft(project())
  assert.equal(oldBudget(project()), 200000)
  assert.equal(oldBudget(project({ budget_min: 5 })), null)
  assert.equal(toProjectRow({ ...draft, clearOldBudget: true }, project()).budget, null)
  const ranged = toProjectRow({ ...draft, budgetMin: '0', budgetMax: '500' }, project())
  assert.deepEqual([ranged.budget, ranged.budget_min, ranged.budget_max], [null, 0, 500])
  const written = toProjectRow({ ...draft, budgetMin: '₹ 5,00,000', budgetMax: ' ' }, project())
  assert.deepEqual([written.budget_min, written.budget_max], [500000, null])
})

test('every check names the part and the field to put right', () => {
  const draft = toDraft(project())
  const check = (change) => {
    const p = checkDraft({ ...draft, ...change })
    return p && `${p.part} ${p.field} ${p.message}`
  }
  assert.equal(check({}), null)
  assert.equal(check({ title: '  ' }), 'story edit-title Project title is required.')
  assert.equal(check({ logline: '' }), 'story edit-logline Logline is required.')
  assert.equal(check({ logline: 'x'.repeat(91) }), 'story edit-logline Logline must be 90 characters or less.')
  assert.equal(check({ description: '\n' }), 'story edit-description Description is required.')
  assert.equal(check({ description: 'x '.repeat(1001) }), 'story edit-description Description must be 1000 characters or less, excluding spaces.')
  assert.equal(check({ location: ' ' }), 'details edit-location Location is required.')
  assert.equal(check({ shootStart: '2027-02-02', shootEnd: '2027-02-01' }), 'details edit-shoot-end Shoot end date must not be earlier than start date.')
  assert.equal(check({ shootStart: '2027-02-02', shootEnd: '2027-02-02' }), null)
  assert.equal(check({ shootStart: '0027-02-02' }), 'details edit-shoot-start Write the year of the start date in full, like 2027.')
  assert.equal(check({ shootEnd: '0027-02-02' }), 'details edit-shoot-end Write the year of the end date in full, like 2027.')
  assert.equal(check({ budgetMin: '-1' }), 'details edit-budget-min Minimum budget must be a valid positive number.')
  assert.equal(check({ budgetMax: 'abc' }), 'details edit-budget-max Maximum budget must be a valid positive number.')
  assert.equal(check({ budgetMin: '10', budgetMax: '9' }), 'details edit-budget-max Maximum budget must not be less than minimum budget.')
  assert.match(check({ roles: [{ id: 1, name: 'Editor', needed: 1, filled: 2 }] }), /^roles null You already have 2 accepted for “Editor”/)
})

test('a story is cut after 1000 letters, not counting spaces', () => {
  const story = 'word '.repeat(300)
  assert.equal(storyLetters(limitStory(story)), 1000)
  assert.equal(limitStory('short one'), 'short one')
  assert.equal(limitStory('x'.repeat(1000) + '   '), 'x'.repeat(1000) + '   ')
})

test('tags', () => {
  const draft = { ...toDraft(project()), tagText: ' Travel paid ' }
  assert.deepEqual(addTypedTag(draft).draft.tags, ['Night', 'Travel paid'])
  assert.equal(addTypedTag(draft).draft.tagText, '')
  assert.equal(addTypedTag({ ...draft, tagText: ' ' }).problem, undefined)
  assert.match(addTypedTag({ ...draft, tagText: 'night' }).problem.message, /already been added/)
  assert.match(addTypedTag({ ...draft, tagText: 'x'.repeat(33) }).problem.message, /32 characters/)
  assert.match(addTypedTag({ ...draft, tags: Array.from({ length: 10 }, (_, i) => `t${i}`) }).problem.message, /up to 10 tags/)
})

test('roles are added, changed and removed', () => {
  let draft = addRole(toDraft(project()), 'Gaffer', project())
  assert.deepEqual(draft.roles[2], { id: null, name: 'Gaffer', level: 'Intermediate', needed: 1, filled: 0 })
  assert.equal(addRole(draft, 'gaffer', project()), draft)
  assert.equal(hasRole(draft, 'EDITOR'), true)
  draft = removeRole(changeRole(draft, 0, { needed: 3, level: '' }), 1)
  const changes = roleChanges(draft, project())
  assert.deepEqual(changes.removed, [2])
  assert.deepEqual(changes.changed.map((r) => [r.id, r.needed, r.level]), [[1, 3, '']])
  assert.deepEqual(changes.added.map((r) => r.name), ['Gaffer'])
})

test('a removed role that is added again is the same role', () => {
  const draft = addRole(removeRole(toDraft(project()), 1), 'Actor', project())
  assert.deepEqual(roleChanges(draft, project()), { removed: [], changed: [], added: [] })
})

test('a role never has fewer places than people', () => {
  const crowded = project({ rawRoles: [{ id: 1, role: 'Editor', positions_needed: 1, positions_filled: 1 }], applicants: [1, 2].map((id) => ({ id, project_role_id: 1, status: 'accepted' })) })
  assert.deepEqual([toDraft(crowded).roles[0].needed, toDraft(crowded).roles[0].filled], [2, 2])
})

test('files are checked by type, name and size', () => {
  assert.equal(posterProblem(file('a.jpg', 'image/jpeg', 10)), '')
  assert.match(posterProblem(file('a.gif', 'image/gif')), /JPG, PNG, or WebP/)
  assert.match(posterProblem(file('a.txt', 'image/png')), /JPG, PNG, or WebP/)
  assert.match(posterProblem(file('a.png', 'image/png', 10.1)), /10 MB or smaller/)
  assert.equal(scriptProblem(file('a.PDF', '')), '')
  assert.match(scriptProblem(file('a.docx', 'application/msword')), /PDF/)
  assert.match(scriptProblem(file('a.pdf', 'application/pdf', 26)), /25 MB or smaller/)
})

test('only posters this creator uploaded can be cleaned up', () => {
  const base = 'https://x.supabase.co/storage/v1/object/public/project-posters/'
  assert.equal(posterStoragePath(`${base}me/a%20b.png?x=1`, 'me'), 'me/a b.png')
  assert.equal(posterStoragePath('me/a.png', 'me'), 'me/a.png')
  assert.equal(posterStoragePath(`${base}you/a.png`, 'me'), null)
  assert.equal(posterStoragePath('/images/poster.png', 'me'), null)
  assert.equal(posterStoragePath('https://elsewhere.com/me/a.png', 'me'), null)
  assert.equal(posterStoragePath(null, 'me'), null)
})

test('locations are suggested for the place being typed', () => {
  assert.equal(suggestLocations('').length, 14)
  assert.deepEqual(suggestLocations('mum'), ['Mumbai'])
  assert.deepEqual(suggestLocations('Mumbai'), [])
  assert.equal(suggestLocations('Mumbai, ').includes('Mumbai'), false)
  assert.deepEqual(suggestLocations('Mumbai, pu'), ['Pune', 'Jaipur'])
  assert.deepEqual(['Mumbai', 'mum', '', 'Mumbai, Nashik'].map(unknownPlace), ['', '', '', 'Nashik'])
  assert.equal(withLocation('Mumbai, pu', 'Pune'), 'Mumbai, Pune')
  assert.equal(withLocation('pu', 'Pune'), 'Pune')
})
