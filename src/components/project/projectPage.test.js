import test from 'node:test'
import assert from 'node:assert/strict'
import {
  filmDetails,
  ownRoles,
  roleRow,
  rolesSummary,
  scriptPanel,
  storyParagraphs,
  visitorStatus,
} from './projectPage.js'

const ME = 'me'
const role = (id, needed, filled, extra) => ({ id, role: `Role ${id}`, positions_needed: needed, positions_filled: filled, ...extra })
const application = (roleId, status, extra) => ({ id: roleId * 10, applicant_id: ME, project_role_id: roleId, name: 'meera', role: `Role ${roleId}`, status, ...extra })
const project = (extra) => ({
  status: 'Open',
  genre: '',
  location: 'pune',
  creator_id: 'c',
  creator: { id: 'c', name: 'rahul', role: 'Director', avatar: null, location: 'mumbai' },
  budget_min: null,
  budget_max: null,
  tags: [],
  rawRoles: [role(1, 1, 0), role(2, 2, 2)],
  applicants: [],
  script_url: 'a.pdf',
  script_visibility: 'ACCEPTED_TEAM',
  ...extra,
})

test('an accepted application counts before a pending one, and other people never count', () => {
  const applicants = [application(1, 'rejected'), application(2, 'pending'), application(3, 'accepted')]
  assert.equal(visitorStatus({ applicants }, ME), 'accepted')
  assert.equal(visitorStatus({ applicants: applicants.slice(0, 2) }, ME), 'pending')
  assert.equal(visitorStatus({ applicants: applicants.slice(0, 1) }, ME), 'rejected')
  assert.equal(visitorStatus({ applicants }, 'someone-else'), null)
  assert.equal(visitorStatus({ applicants }, undefined), null)
  assert.equal(visitorStatus({ applicants: null }, ME), null)
})

test('a story is split at blank lines', () => {
  assert.deepEqual(storyParagraphs('One\nstill one\r\n\r\n  Two \n \n\nThree\n'), ['One\nstill one', 'Two', 'Three'])
  assert.deepEqual(storyParagraphs(null), [])
})

test('what a visitor can do about a role', () => {
  const open = project()
  assert.equal(roleRow(role(1, 1, 0), open, ME, false).action, 'apply')
  assert.equal(roleRow(role(1, 1, 0), open, undefined, false).action, 'apply')

  const filled = roleRow(role(2, 2, 2), open, ME, false)
  assert.deepEqual([filled.action, filled.note, filled.faded], [null, 'Filled', true])

  const closed = roleRow(role(1, 1, 0), project({ status: 'In Production' }), ME, false)
  assert.deepEqual([closed.action, closed.note], [null, 'Closed'])
  assert.equal(roleRow(role(1, 1, 0), project({ status: 'Completed' }), ME, false).note, 'Completed')

  const failed = roleRow(role(1, 1, 0), project({ applicants: null }), ME, true)
  assert.deepEqual([failed.action, failed.filled], ['retry', null])
  assert.equal(roleRow(role(1, 1, null), open, ME, false).action, 'retry')
})

test('an application decides its own role only, whatever else is true of the role', () => {
  const states = { pending: ['Applied, pending', 'withdraw'], accepted: ['On the team', null], rejected: ['Not selected', null], withdrawn: ['Withdrawn', null] }
  for (const [status, [note, action]] of Object.entries(states)) {
    const withApplication = project({ applicants: [application(1, status)] })
    const row = roleRow(role(1, 1, 1), withApplication, ME, false)
    assert.deepEqual([row.note, row.action, row.applicationId], [note, action, 10])
    assert.equal(row.highlight, ['pending', 'accepted'].includes(status))
    assert.equal(roleRow(role(3, 1, 0), withApplication, ME, false).action, 'apply')
    assert.equal(roleRow(role(1, 1, 0), withApplication, 'someone-else', false).action, 'apply')
  }
})

test('the count beside Roles Needed', () => {
  assert.equal(rolesSummary(project(), false), '1 of 2 open')
  assert.equal(rolesSummary(project(), true), 'Availability unavailable')
  assert.equal(rolesSummary(project({ status: 'Completed' }), false), 'Project completed')
  assert.equal(rolesSummary(project({ status: 'Closed' }), false), 'Applications closed')
  assert.equal(rolesSummary(project({ rawRoles: [] }), false), 'No open roles')
})

test('the script panel says why a script is closed, and opens it whenever there is a link', () => {
  const panel = (extra, status, link = false) => {
    const { title, locked, action } = scriptPanel(project(extra), status, link)
    return [title, locked, action]
  }
  const applicants = { script_visibility: 'APPLICANTS' }
  const everyone = { script_visibility: 'PUBLIC' }
  assert.deepEqual(panel({ script_url: null }, null), ['Script not available yet', false, null])
  assert.deepEqual(panel(everyone, null, true), ['Read the Script', false, 'read'])
  assert.deepEqual(panel(everyone, null), ['Read the Script', false, 'retry'])
  assert.deepEqual(panel({}, null), ['Private Screenplay', true, null])
  assert.deepEqual(panel({}, 'pending'), ['Private Screenplay', true, null])
  assert.deepEqual(panel({}, 'accepted'), ['Read the Script', false, 'retry'])
  assert.deepEqual(panel(applicants, null), ['Screenplay Protected', true, null])
  assert.deepEqual(panel(applicants, 'rejected'), ['Screenplay Protected', true, null])
  assert.deepEqual(panel(applicants, 'pending'), ['Read the Script', false, 'retry'])
  assert.deepEqual(panel({ ...applicants, status: 'Closed' }, null), ['Screenplay Protected', true, null])
})

test('the team reads which roles are their own, each one once', () => {
  const mine = (...applicants) => ownRoles(project({ applicants }), ME)
  assert.equal(mine(application(1, 'accepted', { role: 'Director of Photography (DP) / Cinematographer' }), application(2, 'pending')), 'You’re the Director of Photography')
  assert.equal(mine(application(1, 'accepted'), application(2, 'accepted'), application(2, 'accepted')), 'You’re Role 1 and Role 2')
  assert.equal(mine(application(1, 'accepted'), application(2, 'accepted'), application(3, 'accepted')), 'You’re Role 1, Role 2 and Role 3')
  assert.equal(mine(application(1, 'accepted', { applicant_id: 'somebody else' })), 'You’re the Collaborator')
})

test('only the details that are filled in are listed, with genre and timeline', () => {
  const rows = filmDetails(project({ genre: 'Drama', timeline: 'March', tags: ['Night', 'Rain'] }))
  assert.deepEqual(rows.map((r) => [r.label, r.value]), [['Genre', 'Drama'], ['Location', 'Pune'], ['Tags', 'Night, Rain'], ['Timeline', 'March']])
  assert.deepEqual(filmDetails(project()).map((r) => r.label), ['Location'])
  assert.deepEqual(filmDetails(project({ tags: null, location: null })), [])
  const full = project({
    genre: 'Horror', timeline: 'March', budget: 200000, format: 'Short Film', language: 'English', target: 'Festival',
    shoot_start_date: '2027-03-03', shoot_end_date: null, tags: ['No VFX'],
  })
  assert.deepEqual(filmDetails(full).map((r) => r.label), ['Genre', 'Format', 'Shoot Dates', 'Location', 'Language', 'Budget Range', 'Target', 'Tags', 'Timeline'])
})
