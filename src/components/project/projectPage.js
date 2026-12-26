// What the project page says and allows, kept apart from how it looks. No React here, so it can be tested alone.
import { shortRole, upperFirst } from '../home/cardText.js'
import { formatBudgetRange, formatShootDates } from '../../utils/projectDetailsFormatters.js'
import { getRoleOccupancy } from './projectRoleUtils.js'

export const isRecruiting = (project) => project.status === 'Open'

/** The visitor's applications to this project. Accepted counts before pending, pending before anything else. */
export function visitorStatus(project, userId) {
  if (!userId) return null
  const mine = (project.applicants || []).filter((a) => a.applicant_id === userId).map((a) => a.status)
  return ['accepted', 'pending'].find((status) => mine.includes(status)) || mine[0] || null
}

/** Everything that can stand under Project Details. */
export function detailRows(project) {
  return [
    { label: 'Format', value: project.format },
    { label: 'Shoot Dates', value: formatShootDates(project.shoot_start_date, project.shoot_end_date) },
    { label: 'Location', value: upperFirst(project.location) },
    { label: 'Language', value: project.language },
    { label: 'Budget Range', value: formatBudgetRange(project.budget_min, project.budget_max, project.budget) },
    { label: 'Target', value: project.target },
    { label: 'Tags', tags: project.tags },
  ]
}

/** The Project Details list for everybody but the creator: only what the creator filled in */
export function filmDetails(project) {
  return [{ label: 'Genre', value: project.genre }, ...detailRows(project), { label: 'Timeline', value: project.timeline }]
    .map(({ label, value, tags }) => ({ label, value: tags?.length ? tags.join(', ') : value }))
    .filter(({ value }) => value)
}

/** "You’re the Editor", or "You’re Editor and Gaffer" */
export function ownRoles(project, userId) {
  const names = (project.applicants || []).filter((a) => a.applicant_id === userId && a.status === 'accepted').map((a) => shortRole(a.role))
  const roles = [...new Set(names)]
  if (roles.length < 2) return `You’re the ${roles[0] || 'Collaborator'}`
  return `You’re ${roles.slice(0, -1).join(', ')} and ${roles.at(-1)}`
}

/** One entry per paragraph; single line breaks inside a paragraph are kept */
export function storyParagraphs(description) {
  return (description || '').replace(/\r\n?/g, '\n').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
}

const APPLICATION_WORDS = {
  pending: 'Applied, pending',
  accepted: 'On the team',
  rejected: 'Not selected',
  withdrawn: 'Withdrawn',
}

/**
 * One row under Roles Needed: how many places are filled, and what this visitor can do.
 * action: 'apply' | 'withdraw' | 'retry' | null
 */
export function roleRow(role, project, userId, applicationsError) {
  const { requiredCount, acceptedCount, isFilled, isAvailable } = getRoleOccupancy(role)
  const unknown = applicationsError || !isAvailable
  const application = userId && !applicationsError
    ? (project.applicants || []).find((a) => a.applicant_id === userId && String(a.project_role_id) === String(role.id))
    : null
  const row = {
    id: role.id,
    name: role.role,
    level: role.experience_level || '',
    needed: requiredCount,
    filled: unknown ? null : acceptedCount,
    applicationId: application?.id,
    note: '',
    highlight: false,
    action: null,
  }
  if (application) {
    row.note = APPLICATION_WORDS[application.status] || APPLICATION_WORDS.pending
    row.action = row.note === APPLICATION_WORDS.pending ? 'withdraw' : null
    row.highlight = ['pending', 'accepted'].includes(application.status)
  } else if (unknown) {
    row.action = 'retry'
  } else if (!isRecruiting(project)) {
    row.note = project.status === 'Completed' ? 'Completed' : 'Closed'
  } else if (isFilled) {
    row.note = 'Filled'
  } else {
    row.action = 'apply'
  }
  row.faded = !row.action && !row.highlight
  return row
}

/** How many roles still have a free place */
export const openRoles = (project) => project.rawRoles.filter((role) => !getRoleOccupancy(role).isFilled).length

export function rolesSummary(project, applicationsError) {
  if (project.rawRoles.length === 0) return 'No open roles'
  if (applicationsError) return 'Availability unavailable'
  if (project.status === 'Completed') return 'Project completed'
  if (!isRecruiting(project)) return 'Applications closed'
  return `${openRoles(project)} of ${project.rawRoles.length} open`
}

/**
 * The script panel: what it says for this visitor and which buttons it has.
 * action: 'read' | 'retry' | null
 */
export function scriptPanel(project, status, hasLink) {
  if (!project.script_url) {
    return { title: 'Script not available yet', text: "The creator hasn't uploaded a screenplay for this project.", locked: false, action: null }
  }
  if (hasLink) {
    return { title: 'Read the Script', text: 'Read the screenplay shared by the project creator.', locked: false, action: 'read' }
  }
  const isPublic = project.script_visibility === 'PUBLIC'
  const forApplicants = project.script_visibility === 'APPLICANTS'
  if (isPublic || status === 'accepted' || (forApplicants && status === 'pending')) {
    return { title: 'Read the Script', text: "We couldn't open the script just now.", locked: false, action: 'retry' }
  }
  const turnedDown = status === 'rejected' || status === 'withdrawn'
  if (forApplicants) {
    return {
      title: 'Screenplay Protected',
      text: turnedDown
        ? 'Script access is limited to active applicants and team members.'
        : 'Apply for a role on this project to access the screenplay.',
      locked: true,
      action: null,
    }
  }
  return {
    title: 'Private Screenplay',
    text: status === 'pending'
      ? 'Your application is awaiting review. Script access unlocks if you join the team.'
      : turnedDown
        ? 'Script access is limited to confirmed cast and crew.'
        : 'This screenplay is available to confirmed cast and crew.',
    locked: true,
    action: null,
  }
}
