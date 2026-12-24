// What the creator's project page says and allows, kept apart from how it looks. No React here, so it can be tested alone.
import { countText } from '../../explore/exploreFilters.js'
import { upperFirst } from '../../home/cardText.js'
import { detailRows, isRecruiting } from '../projectPage.js'
import { getRoleOccupancy } from '../projectRoleUtils.js'

const TABS = ['overview', 'roles', 'applications', 'team']

/** The tab that an address like "?tab=Applications" asks for, or null */
export function tabFrom(value) {
  const tab = (value || '').toLowerCase()
  return TABS.includes(tab) ? tab : null
}

const applicantsOf = (project, status) => (project.applicants || []).filter((a) => a.status === status)

const isFor = (application, role) =>
  application.project_role_id ? String(application.project_role_id) === String(role.id) : application.role === role.role

const roleOf = (project, application) => project.rawRoles.find((role) => isFor(application, role))

const occupancyOf = (project, role) => getRoleOccupancy(role, project.applicants, { isCreator: true })

/** One row per role. `filled` and `left` are null when the numbers could not be loaded. */
export function roleRows(project, failed) {
  return project.rawRoles.map((role) => {
    const { requiredCount, acceptedCount, remainingSlots, isFilled, isAvailable } = occupancyOf(project, role)
    const known = isAvailable && !failed
    return {
      id: role.id,
      name: role.role,
      level: role.experience_level || '',
      needed: requiredCount,
      filled: known ? acceptedCount : null,
      left: known ? remainingSlots : null,
      isFull: known && isFilled,
      waiting: failed ? 0 : applicantsOf(project, 'pending').filter((a) => isFor(a, role)).length,
    }
  })
}

/** How many places the project has, and how many of them are taken */
export function positions(project) {
  const rows = roleRows(project, false)
  return {
    needed: rows.reduce((sum, row) => sum + row.needed, 0),
    filled: rows.reduce((sum, row) => sum + (row.filled || 0), 0),
  }
}

export function positionsText(project, failed) {
  if (failed) return 'Capacity unavailable'
  const { filled, needed } = positions(project)
  return `${filled} of ${needed} positions filled`
}

/** The four tabs with the short line under each name. `hot` asks for the creator's attention. */
export function manageTabs(project, { failed, loading }) {
  const { filled, needed } = positions(project)
  const received = project.applicants?.length || 0
  const waiting = applicantsOf(project, 'pending').length
  const team = applicantsOf(project, 'accepted').length
  const unknown = loading ? 'Loading' : failed ? 'Unavailable' : null
  const applications = waiting ? `${waiting} to review` : received ? `${received} received` : 'None yet'
  return [
    { id: 'overview', name: 'Overview', about: 'Story, script' },
    { id: 'roles', name: 'Roles', about: failed ? 'Unavailable' : needed ? `${filled} of ${needed} filled` : 'None yet' },
    { id: 'applications', name: 'Applications', about: unknown || applications, hot: !unknown && waiting > 0 },
    { id: 'team', name: 'Team', about: unknown || (team ? countText(team, 'member') : 'None yet') },
  ]
}

/** The rows of Project Details in the order the creator sees them, with the field of the edit window that fills each one */
const DETAIL_FIELDS = {
  'Format': 'edit-format',
  'Language': 'edit-language',
  'Shoot Dates': 'edit-shoot-start',
  'Location': 'edit-location',
  'Budget Range': 'edit-budget-min',
  'Target': 'edit-target',
  'Tags': 'edit-tag',
}

/** Every row of Project Details; the creator can add the missing ones */
export function creatorDetails(project) {
  const rows = detailRows(project)
  return Object.entries(DETAIL_FIELDS).map(([label, field]) => {
    const row = rows.find((r) => r.label === label)
    const missing = !row.value && !row.tags?.length
    // On a phone, two short ones share a line
    return { ...row, field, missing, wide: label === 'Budget Range' ? !missing && row.value.length > 16 : row.wide }
  })
}

/** What the creator sees about the script; the same kind of panel as scriptPanel() makes for visitors */
export function creatorScriptPanel(project, hasLink) {
  if (!project.script_url) {
    return { title: 'No Script Yet', text: 'No script has been uploaded for this project yet.', action: 'upload' }
  }
  if (!hasLink) {
    return { title: 'Script', text: "We couldn't open the script just now.", action: 'retry' }
  }
  return {
    title: 'Script',
    text: 'Your screenplay is attached. You can preview or open the file here.',
    action: 'read',
    openLabel: 'Open Script',
  }
}

// ---------- applications ----------

export const APPLICATION_STATUSES = [
  { value: 'pending', name: 'Pending' },
  { value: 'accepted', name: 'Accepted' },
  { value: 'rejected', name: 'Rejected' },
  { value: 'withdrawn', name: 'Withdrawn' },
  { value: 'all', name: 'All' },
]

export function countByStatus(project, status) {
  return status === 'all' ? (project.applicants || []).length : applicantsOf(project, status).length
}

/** @param filters - { status, role }; an empty role means every role */
export function filterApplications(project, { status, role }) {
  return (project.applicants || []).filter((a) => (status === 'all' || a.status === status) && (!role || a.role === role))
}

/** Every role that can be chosen in the filter, including ones that people applied for before they were removed */
export function roleNames(project) {
  const names = [...project.rawRoles.map((r) => r.role), ...(project.applicants || []).map((a) => a.role)]
  return [...new Set(names)].sort()
}

export function noApplicationsText(project, { status, role }) {
  if (!project.applicants?.length) return 'No applications received yet.'
  return `No ${status === 'all' ? '' : `${status} `}applications${role ? ` for ${role}` : ''}.`
}

export function isRoleFull(project, application) {
  const role = roleOf(project, application)
  return Boolean(role) && occupancyOf(project, role).isFilled
}

/** The people who will be turned down when this application takes the last place of its role */
export function rivalsFor(project, application) {
  const role = roleOf(project, application)
  if (!role || occupancyOf(project, role).remainingSlots !== 1) return []
  return applicantsOf(project, 'pending').filter((a) => a.id !== application.id && isFor(a, role))
}

/** @param film - its name, where it would not be clear which film this is about */
export function acceptWarning(application, rivals, film) {
  const others = rivals.length === 1
    ? `${upperFirst(rivals[0].name)} also applied for it and will be told they weren’t selected.`
    : `${rivals.length} other people applied for it and will be told they weren’t selected.`
  const place = film ? `${application.role} place on ${film}` : `${application.role} place`
  return `This fills your last ${place}. ${others}`
}

/** The project as the database leaves it after accepting or rejecting, shown until it is loaded again */
export function afterDecision(project, application, decision) {
  const rivals = decision === 'accept' ? rivalsFor(project, application).map((a) => a.id) : []
  const role = decision === 'accept' ? roleOf(project, application) : null
  const filled = role && (occupancyOf(project, role).acceptedCount || 0) + 1
  return {
    ...project,
    applicants: project.applicants.map((a) => {
      if (a.id === application.id) return { ...a, status: decision === 'accept' ? 'accepted' : 'rejected' }
      return rivals.includes(a.id) ? { ...a, status: 'rejected' } : a
    }),
    rawRoles: project.rawRoles.map((r) => (r === role ? { ...r, positions_filled: filled } : r)),
  }
}

// ---------- team ----------

const MOST_CARDS = 4

/**
 * The team and the places that are still empty. Up to four are drawn as large cards, one per place;
 * more become a list, where the empty places of a role share one line.
 */
export function teamSeats(project) {
  const members = applicantsOf(project, 'accepted').map((a) => ({
    id: a.id,
    personId: a.applicant_id,
    name: upperFirst(a.name),
    photo: a.avatar,
    line: [a.role, upperFirst(a.location)].filter(Boolean).join(', '),
  }))
  const roles = roleRows(project, false).filter((row) => row.left > 0)
  const openCount = roles.reduce((sum, row) => sum + row.left, 0)
  const layout = members.length + openCount > MOST_CARDS ? 'lines' : 'cards'
  const recruiting = isRecruiting(project)
  const oneLine = recruiting ? 'Open position' : 'Not filled'

  const open = layout === 'cards'
    ? roles.flatMap((row) => Array.from({ length: row.left }, (_, i) => ({
        id: `${row.id}-${i}`, name: row.name, line: oneLine, waiting: i === 0 ? row.waiting : 0,
      })))
    : roles.map((row) => ({
        id: row.id,
        name: row.name,
        line: row.left === 1 ? oneLine : recruiting ? countText(row.left, 'open position') : `${row.left} not filled`,
        waiting: row.waiting,
      }))
  const openText = openCount === 0
    ? ''
    : `${countText(openCount, 'position')} ${openCount === 1 ? 'is' : 'are'} ${recruiting ? 'still open' : 'not filled'}.`
  return { layout, members, open, openText }
}

// ---------- deleting ----------

/** @param project - its applicants are null when they could not be loaded */
export function deleteWarning(project) {
  const count = project.applicants?.length
  const applications = count === 0
    ? ''
    : ` its ${count === undefined ? 'applications' : count === 1 ? 'application' : `${count} applications`}`
  const all = applications ? `Its roles,${applications} and its team chat` : 'Its roles and its team chat'
  return `${all} will be deleted for everyone. You can’t undo this.`
}
