// What My Projects and the Dashboard say, kept apart from how it looks. No React here, so it can be tested alone.
import { shortRole, upperFirst } from '../home/cardText.js'
import { positions } from '../project/creator/creatorPage.js'
import { isRecruiting } from '../project/projectPage.js'
import { formatProjectStatus } from '../project/projectRoleUtils.js'
import { toApplicant } from '../project/toApplicant.js'

const newestFirst = (a, b) => String(b.created_at || '').localeCompare(String(a.created_at || ''))

const sentence = (text) => upperFirst(text.toLowerCase())

// ---------- the creator's films ----------

/**
 * The creator's films, each with the people who applied to it
 * @param applications - rows of the database, or null when they could not be loaded; then `applicants` is null too
 */
export function toFilms(projects, applications) {
  return projects.map((p) => ({
    id: p.id,
    title: p.title?.trim() || 'Untitled Project',
    poster: p.poster_url || null,
    status: formatProjectStatus(p.status),
    rawRoles: p.roles || [],
    applicants: applications && applications.filter((a) => String(a.project_id) === String(p.id)).map(toApplicant),
  }))
}

/** Someone who applied for two roles is still one person */
const countPeople = (applications) => new Set(applications.map((a) => a.applicant_id)).size

const wantToJoin = (count) => (count === 1 ? '1 person wants to join' : `${count} people want to join`)

/**
 * The two lines under a film's name: `status` and `filled` make the first one, `note` is the second.
 * `hot` asks for the creator's attention.
 */
export function filmLines(film) {
  const { needed, filled } = positions(film)
  const waiting = countPeople((film.applicants || []).filter((a) => a.status === 'pending'))
  const lines = { status: sentence(film.status), filled: needed ? `${filled} of ${needed} filled` : '', note: '', hot: waiting > 0 }
  if (waiting > 0) lines.note = wantToJoin(waiting)
  else if (needed === 0) lines.note = 'No roles added yet'
  else if (filled >= needed) lines.note = 'Team complete'
  else if (film.applicants) lines.note = isRecruiting(film) ? 'No new applications' : 'Applications closed'
  return lines
}

/** Everyone who applied to any of the films, newest first: those still waiting for an answer, and the others */
export function applicationsByAnswer(films) {
  const all = films.flatMap((film) => (film.applicants || []).map((application) => ({ film, application })))
  all.sort((a, b) => newestFirst(a.application, b.application))
  return {
    waiting: all.filter(({ application }) => application.status === 'pending'),
    past: all.filter(({ application }) => application.status !== 'pending'),
  }
}

export function waitingTitle(waiting, filmCount) {
  if (waiting.length === 0) return 'No new applications'
  const people = countPeople(waiting.map(({ application }) => application))
  return `${wantToJoin(people)} your ${filmCount === 1 ? 'film' : 'films'}`
}

/** What became of an application, in the eyes of the creator */
export const ANSWERS = { accepted: 'Accepted', rejected: 'Not selected', withdrawn: 'Withdrew' }

// ---------- your own applications ----------

/** One of your own applications, from a row of the database */
export function toOwnApplication(a) {
  const { project } = a
  return {
    id: a.id,
    status: (a.status || 'pending').toLowerCase(),
    role: a.role?.role || 'Collaborator',
    message: a.message || '',
    created_at: a.created_at || null,
    film: {
      id: project?.id || a.project_id,
      title: project?.title?.trim() || 'Untitled Project',
      poster: project?.poster_url || null,
      status: formatProjectStatus(project?.status),
      location: upperFirst(project?.location),
      creatorId: project?.creator?.id || project?.creator_id || null,
      creatorName: upperFirst(project?.creator?.name) || 'FrameWork creator',
    },
  }
}

const isOver = (film) => film.status === 'Completed' || film.status === 'Closed'

/** The films you are on the team of, with your roles in them: newest first, finished ones last */
export function joinedFilms(applications) {
  const byId = new Map()
  for (const { role, film } of applications.filter((a) => a.status === 'accepted').sort(newestFirst)) {
    if (!byId.has(film.id)) byId.set(film.id, { film, roles: new Set() })
    byId.get(film.id).roles.add(shortRole(role))
  }
  const films = [...byId.values()].map(({ film, roles }) => ({ ...film, role: [...roles].join(', ') }))
  return [...films.filter((film) => !isOver(film)), ...films.filter(isOver)]
}

/** Your other applications: the ones still waiting first, then newest first */
export function openApplications(applications) {
  const others = applications.filter((a) => a.status !== 'accepted').sort(newestFirst)
  return [...others.filter((a) => a.status === 'pending'), ...others.filter((a) => a.status !== 'pending')]
}

/** What a film you joined is doing now */
export const filmStage = (film) => (isRecruiting(film) ? 'Still recruiting' : sentence(film.status))

/** What became of your own application */
export const OWN_ANSWERS = { pending: 'Waiting for an answer', rejected: 'Not selected', withdrawn: 'You withdrew' }

// ---------- both ----------

/** "19 Dec", or "19 December" where there is room; with the year when it is not this one */
export function formatDay(iso, month = 'short', now = new Date()) {
  const date = new Date(iso)
  if (!iso || Number.isNaN(date.getTime())) return ''
  const year = date.getFullYear() === now.getFullYear() ? undefined : 'numeric'
  return date.toLocaleDateString('en-IN', { day: 'numeric', month, year })
}
