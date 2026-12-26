// What the creator's project page says and allows, kept apart from how it looks. No React here, so it can be tested alone.
import { upperFirst } from '../../home/cardText.js'
import { detailRows, isRecruiting } from '../projectPage.js'
import { getRoleOccupancy } from '../projectRoleUtils.js'

export const TABS = [
  { id: 'overview', name: 'Overview' },
  { id: 'roles', name: 'Roles & Applications' },
  { id: 'chat', name: 'Team Chat' },
  { id: 'edit', name: 'Edit' },
]

/** Where the tabs that used to have an address of their own are now; notifications still lead to "applications" */
const OLD_TABS = { applications: 'roles', team: 'chat' }

/** The tab that an address like "?tab=Applications" asks for, or null */
export function tabFrom(value) {
  const tab = (value || '').toLowerCase()
  return OLD_TABS[tab] || TABS.find(({ id }) => id === tab)?.id || null
}

export const statusText = (project) => (isRecruiting(project) ? 'Open, taking applications' : project.status)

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

/** The rows of Project Details in the order the creator sees them, with the field under Edit that fills each one */
const DETAIL_FIELDS = {
  'Genre': 'edit-genre',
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
  const rows = [{ label: 'Genre', value: project.genre }, ...detailRows(project)]
  return Object.entries(DETAIL_FIELDS).map(([label, field]) => {
    const { value, tags } = rows.find((row) => row.label === label)
    return { label, field, value: (tags ? tags.join(', ') : value) || '' }
  })
}

/** Who may read the script, in one line */
export const READERS = {
  ACCEPTED_TEAM: 'Only the team can read it.',
  APPLICANTS: 'The team and applicants can read it.',
  PUBLIC: 'Everybody can read it.',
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
