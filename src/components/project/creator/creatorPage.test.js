import test from 'node:test'
import assert from 'node:assert/strict'
import {
  acceptWarning,
  afterDecision,
  countByStatus,
  creatorDetails,
  creatorScriptPanel,
  deleteWarning,
  filterApplications,
  isRoleFull,
  manageTabs,
  noApplicationsText,
  positionsText,
  rivalsFor,
  roleNames,
  roleRows,
  tabFrom,
  teamSeats,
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
const ready = { failed: false, loading: false }

test('the address chooses the tab in any letter case, and nonsense chooses none', () => {
  assert.equal(tabFrom('Applications'), 'applications')
  assert.equal(tabFrom('nothing'), null)
  assert.equal(tabFrom(null), null)
})

test('tabs say what is inside', () => {
  assert.deepEqual(manageTabs(project(), ready).map((t) => t.about), ['Story, script', '2 of 5 filled', '3 to review', '2 members'])
  assert.deepEqual(manageTabs(project({ rawRoles: [], applicants: [] }), ready).map((t) => t.about), ['Story, script', 'None yet', 'None yet', 'None yet'])
  const reviewed = project({ applicants: [application(12, 2, 'Sana', 'accepted')] })
  assert.deepEqual(manageTabs(reviewed, ready).slice(2).map((t) => t.about), ['1 received', '1 member'])
})

test('only waiting applications ask for attention', () => {
  assert.equal(manageTabs(project(), ready)[2].hot, true)
  assert.equal(manageTabs(project({ applicants: [] }), ready)[2].hot, false)
  assert.equal(manageTabs(project({ applicants: null }), { failed: true }).slice(1).every((t) => t.about === 'Unavailable' && !t.hot), true)
  assert.deepEqual(manageTabs(project({ applicants: null }), { loading: true }).slice(2).map((t) => t.about), ['Loading', 'Loading'])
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

test('project details list every row and mark the missing ones', () => {
  const rows = creatorDetails(project({ budget_min: 100, budget_max: null, language: 'Hindi' }))
  assert.deepEqual(rows.map((r) => r.label), ['Format', 'Language', 'Shoot Dates', 'Location', 'Budget Range', 'Target', 'Tags'])
  assert.deepEqual(rows.filter((r) => r.missing).map((r) => r.label), ['Format', 'Shoot Dates', 'Target', 'Tags'])
  assert.equal(rows[4].wide, false)
  assert.equal(creatorDetails(project({ budget_min: 2000000, budget_max: 5000000 }))[4].wide, true)
  assert.equal(creatorDetails(project({ tags: ['Night'] }))[6].missing, false)
})

test('the script can be uploaded, read or tried again', () => {
  assert.equal(creatorScriptPanel(project(), false).action, 'upload')
  assert.equal(creatorScriptPanel(project({ script_url: 'c/a.pdf' }), true).action, 'read')
  assert.equal(creatorScriptPanel(project({ script_url: 'c/a.pdf' }), false).action, 'retry')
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

test('a small team gets a card for every place, a larger one a line for every role', () => {
  const small = teamSeats(project({ rawRoles: [role(2, 'Actor', 3, 1), role(3, 'Writer', 1, 1)] }))
  assert.equal(small.layout, 'cards')
  assert.deepEqual(small.members.map((m) => [m.name, m.line]), [['Sana', 'Actor, Pune'], ['Isha', 'Writer, Pune']])
  assert.deepEqual(small.open.map((o) => [o.name, o.line, o.waiting]), [['Actor', 'Open position', 1], ['Actor', 'Open position', 0]])
  assert.equal(small.openText, '2 positions are still open.')

  const large = teamSeats(project())
  assert.equal(large.layout, 'lines')
  assert.deepEqual(large.open.map((o) => [o.name, o.line, o.waiting]), [['Editor', 'Open position', 2], ['Actor', '2 open positions', 1]])

  const closed = teamSeats(project({ status: 'Closed' }))
  assert.deepEqual(closed.open.map((o) => o.line), ['Not filled', '2 not filled'])
  assert.equal(closed.openText, '3 positions are not filled.')
  assert.equal(teamSeats(project({ rawRoles: [] })).openText, '')
})

test('the delete warning names what goes', () => {
  assert.equal(deleteWarning(project()), 'Its roles, its 6 applications and its team chat will be deleted for everyone. You can’t undo this.')
  assert.match(deleteWarning(project({ applicants: [application(1, 1, 'A', 'pending')] })), /^Its roles, its application and its team chat/)
  assert.match(deleteWarning(project({ applicants: null })), /^Its roles, its applications and its team chat/)
  assert.match(deleteWarning(project({ applicants: [] })), /^Its roles and its team chat/)
})
