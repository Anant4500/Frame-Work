import test from 'node:test'
import assert from 'node:assert/strict'
import {
  acceptWarning,
  afterDecision,
  countByStatus,
  creatorDetails,
  deleteWarning,
  filterApplications,
  isRoleFull,
  noApplicationsText,
  positionsText,
  rivalsFor,
  roleNames,
  roleRows,
  statusText,
  tabFrom,
} from './creatorPage.js'

const role = (id, name, needed, filled, level) => ({ id, role: name, positions_needed: needed, positions_filled: filled, experience_level: level })
const application = (id, roleId, name, status, extra) => ({ id, applicant_id: `p${id}`, project_role_id: roleId, role: { 1: 'Editor', 2: 'Actor', 3: 'Writer' }[roleId], name, status, location: 'pune', avatar: null, ...extra })
const project = (extra) => ({
  status: 'Open',
  location: 'mumbai',
  tags: [],
  rawRoles: [role(1, 'Editor', 1, 0, 'Student'), role(2, 'Actor', 3, 1), role(3, 'Writer', 1, 1)],
  applicants: [
    application(10, 1, 'meera', 'pending'),
    application(11, 1, 'Kabir', 'pending'),
    application(12, 2, 'Sana', 'accepted'),
    application(13, 2, 'Dev', 'pending'),
    application(14, 3, 'Isha', 'accepted'),
    application(15, 3, 'Rohan', 'rejected'),
  ],
  ...extra,
})
test('the address chooses the tab in any letter case, and nonsense chooses none', () => {
  assert.equal(tabFrom('Edit'), 'edit')
  assert.equal(tabFrom('Applications'), 'roles')
  assert.equal(tabFrom('team'), 'chat')
  assert.equal(tabFrom('nothing'), null)
  assert.equal(tabFrom(null), null)
})

test('only an open project takes applications', () => {
  assert.equal(statusText(project()), 'Open, taking applications')
  assert.equal(statusText(project({ status: 'In Production' })), 'In Production')
})

test('role rows count places and waiting people', () => {
  const [editor, actor, writer] = roleRows(project(), false)
  assert.deepEqual([editor.level, editor.filled, editor.left, editor.waiting, editor.isFull], ['Student', 0, 1, 2, false])
  assert.deepEqual([actor.level, actor.filled, actor.left, actor.waiting], ['', 1, 2, 1])
  assert.equal(writer.isFull, true)
  assert.deepEqual(roleRows(project(), true).map((r) => [r.filled, r.left, r.isFull, r.waiting]), Array(3).fill([null, null, false, 0]))
  assert.equal(positionsText(project(), false), '2 of 5 positions filled')
  assert.equal(positionsText(project(), true), 'Capacity unavailable')
})

test('project details list every row, also the empty ones', () => {
  const rows = creatorDetails(project({ genre: 'Drama', budget_min: 100, budget_max: null, language: 'Hindi', tags: ['Night', 'Rain'] }))
  assert.deepEqual(rows.map((r) => r.label), ['Genre', 'Format', 'Language', 'Shoot Dates', 'Location', 'Budget Range', 'Target', 'Tags'])
  assert.deepEqual(rows.filter((r) => !r.value).map((r) => [r.label, r.field]), [['Format', 'edit-format'], ['Shoot Dates', 'edit-shoot-start'], ['Target', 'edit-target']])
  assert.equal(rows.at(-1).value, 'Night, Rain')
  assert.equal(creatorDetails(project()).at(-1).value, '')
})

test('applications can be filtered by status and role', () => {
  const p = project()
  assert.deepEqual(filterApplications(p, { status: 'pending', role: '' }).map((a) => a.id), [10, 11, 13])
  assert.deepEqual(filterApplications(p, { status: 'all', role: 'Writer' }).map((a) => a.id), [14, 15])
  assert.equal(countByStatus(p, 'all'), 6)
  assert.equal(countByStatus(p, 'withdrawn'), 0)
  assert.deepEqual(roleNames(project({ applicants: [application(9, null, 'Old', 'pending', { role: 'Collaborator' })] })), ['Actor', 'Collaborator', 'Editor', 'Writer'])
})

test('an empty list says what was looked for', () => {
  assert.equal(noApplicationsText(project({ applicants: [] }), { status: 'pending', role: 'Editor' }), 'No applications received yet.')
  assert.equal(noApplicationsText(project(), { status: 'withdrawn', role: '' }), 'No withdrawn applications.')
  assert.equal(noApplicationsText(project(), { status: 'all', role: 'Gaffer' }), 'No applications for Gaffer.')
})

test('accepting someone for the last place turns down the others, and only then', () => {
  const p = project()
  assert.deepEqual(rivalsFor(p, p.applicants[0]).map((a) => a.id), [11])
  assert.deepEqual(rivalsFor(p, p.applicants[3]), [])
  assert.equal(acceptWarning(p.applicants[0], [p.applicants[1]]), 'This fills your last Editor place. Kabir also applied for it and will be told they weren’t selected.')
  assert.match(acceptWarning(p.applicants[0], [1, 2, 3]), /3 other people applied for it/)

  const after = afterDecision(p, p.applicants[0], 'accept')
  assert.deepEqual(after.applicants.map((a) => a.status), ['accepted', 'rejected', 'accepted', 'pending', 'accepted', 'rejected'])
  assert.equal(after.rawRoles[0].positions_filled, 1)
  assert.equal(isRoleFull(after, after.applicants[1]), true)

  const more = afterDecision(p, p.applicants[3], 'accept')
  assert.deepEqual([more.applicants[3].status, more.applicants[0].status, more.rawRoles[1].positions_filled], ['accepted', 'pending', 2])
})

test('rejecting changes only that application', () => {
  const p = project()
  const after = afterDecision(p, p.applicants[0], 'reject')
  assert.deepEqual(after.applicants.map((a) => a.status), ['rejected', 'pending', 'accepted', 'pending', 'accepted', 'rejected'])
  assert.deepEqual(after.rawRoles, p.rawRoles)
})

test('an application for a role that was removed has no places to fill', () => {
  const lost = application(20, null, 'Old', 'pending', { role: 'Collaborator' })
  const p = project({ applicants: [lost] })
  assert.equal(isRoleFull(p, lost), false)
  assert.deepEqual(rivalsFor(p, lost), [])
  assert.equal(afterDecision(p, lost, 'accept').applicants[0].status, 'accepted')
})

test('the delete warning names what goes', () => {
  assert.equal(deleteWarning(project()), 'Its roles, its 6 applications and its team chat will be deleted for everyone. You can’t undo this.')
  assert.match(deleteWarning(project({ applicants: [application(1, 1, 'A', 'pending')] })), /^Its roles, its application and its team chat/)
  assert.match(deleteWarning(project({ applicants: null })), /^Its roles, its applications and its team chat/)
  assert.match(deleteWarning(project({ applicants: [] })), /^Its roles and its team chat/)
})
