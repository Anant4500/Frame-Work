import test from 'node:test'
import assert from 'node:assert/strict'
import {
  hasOpenRoles,
  ownRoles,
  pairShortRows,
  projectDetails,
  projectFacts,
  roleRow,
  rolesSummary,
  scriptPanel,
  storyParagraphs,
  storySizes,
  teamDetails,
  teamMembers,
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

test('only filled-in facts and details are listed', () => {
  assert.deepEqual(projectFacts(project()), [['Location', 'Pune']])
  assert.deepEqual(projectDetails(project()).map((row) => row.label), ['Location'])
  const full = project({
    genre: 'Horror', timeline: 'March', budget: 200000, format: 'Short Film', language: 'English', target: 'Festival',
    shoot_start_date: '2027-03-03', shoot_end_date: null, tags: ['No VFX'],
  })
  assert.deepEqual(projectFacts(full).map(([label]) => label), ['Genre', 'Location', 'Timeline', 'Budget'])
  assert.deepEqual(projectDetails(full).map((row) => row.label), ['Format', 'Shoot Dates', 'Location', 'Language', 'Budget Range', 'Target', 'Tags'])
})

test('a short detail without a short neighbour takes the whole line', () => {
  // s = short, W = wide
  const paired = (rows) => pairShortRows([...rows].map((c) => ({ wide: c === 'W' }))).map((row) => (row.wide ? 'W' : 's')).join('')
  assert.equal(paired('sWssWWW'), 'WWssWWW')
  assert.equal(paired('ssWsWWW'), 'ssWWWWW')
  assert.equal(paired('sss'), 'ssW')
  assert.equal(paired('ssss'), 'ssss')
  assert.equal(paired('Ws'), 'WW')
  assert.deepEqual(pairShortRows([]), [])
})

test('a story is split at blank lines and starts smaller when it is long', () => {
  assert.deepEqual(storyParagraphs('One\nstill one\r\n\r\n  Two \n \n\nThree\n'), ['One\nstill one', 'Two', 'Three'])
  assert.deepEqual(storyParagraphs(null), [])
  assert.deepEqual(storySizes('a'.repeat(519))[0], 'brief')
  assert.deepEqual(storySizes('a'.repeat(520))[0], 'fair')
  assert.deepEqual(storySizes('a'.repeat(950)), ['full', 'small'])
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
  assert.equal(hasOpenRoles(project(), false), true)
  assert.equal(hasOpenRoles(project({ rawRoles: [role(2, 2, 2)] }), false), false)
  assert.equal(hasOpenRoles(project({ status: 'Closed' }), false), false)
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
  assert.deepEqual(panel(applicants, null), ['Screenplay Protected', true, 'roles'])
  assert.deepEqual(panel(applicants, 'rejected'), ['Screenplay Protected', true, null])
  assert.deepEqual(panel(applicants, 'pending'), ['Read the Script', false, 'retry'])
  assert.deepEqual(panel({ ...applicants, status: 'Closed' }, null), ['Screenplay Protected', true, null])
})

test('the team starts with the director, then the crew', () => {
  const own = project({ applicants: [application(1, 'accepted', { location: 'goa' }), application(2, 'pending')] })
  assert.deepEqual(teamMembers(own, null).map((m) => [m.name, m.line]), [['Rahul', 'Director, Mumbai'], ['Meera', 'Role 1, Goa']])

  const crew = [
    { id: 'c', name: 'rahul', is_creator: true, roles: ['Creator'] },
    { id: ME, name: 'meera', avatar: 'p.jpg', is_creator: false, roles: ['Editor', 'Writer'] },
    { id: 'd', name: 'dev', is_creator: false, roles: ['Actor'] },
  ]
  assert.deepEqual(teamMembers(own, crew).map((m) => [m.id, m.line]), [['c', 'Director, Mumbai'], [ME, 'Editor, Writer'], ['d', 'Actor']])
  assert.deepEqual(teamMembers(project({ creator: null, applicants: null }), null), [])
})

test('the team reads which roles are their own, each one once', () => {
  const mine = (...applicants) => ownRoles(project({ applicants }), ME)
  assert.equal(mine(application(1, 'accepted', { role: 'Director of Photography (DP) / Cinematographer' }), application(2, 'pending')), 'You’re the Director of Photography')
  assert.equal(mine(application(1, 'accepted'), application(2, 'accepted'), application(2, 'accepted')), 'You’re Role 1 and Role 2')
  assert.equal(mine(application(1, 'accepted'), application(2, 'accepted'), application(3, 'accepted')), 'You’re Role 1, Role 2 and Role 3')
  assert.equal(mine(application(1, 'accepted', { applicant_id: 'somebody else' })), 'You’re the Collaborator')
})

test('the team sees the details that are filled in, with genre and timeline', () => {
  const rows = teamDetails(project({ genre: 'Drama', timeline: 'March', tags: ['Night', 'Rain'] }))
  assert.deepEqual(rows.map((r) => [r.label, r.value]), [['Genre', 'Drama'], ['Location', 'Pune'], ['Tags', 'Night, Rain'], ['Timeline', 'March']])
  assert.deepEqual(teamDetails(project()).map((r) => r.label), ['Location'])
})
