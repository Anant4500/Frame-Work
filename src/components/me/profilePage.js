// What your profile says and what has been changed on it, kept apart from how it looks. No React here, so it can be
// tested alone.
import { MAX_BIO_LENGTH } from '../../data/profileSkills.js'
import { upperFirst } from '../home/cardText.js'
import { positions } from '../project/creator/creatorPage.js'
import { isRecruiting } from '../project/projectPage.js'
import { formatProjectStatus } from '../project/projectRoleUtils.js'
import { mostSkills } from '../skills/skillList.js'

const sentence = (text) => upperFirst(text.toLowerCase())

// ---------- the profile ----------

/** The profile as it is saved, from the account that is logged in. A photo or resume that is chosen is a file instead. */
export function toProfile(user) {
  return {
    name: user.name || '',
    experience: user.experienceLevel || '',
    location: user.location || '',
    availability: user.availability || '',
    bio: user.bio || '',
    phone: user.phone || '',
    skills: user.skills || [],
    photo: user.avatar || '',
    resume: user.resumeUrl || '',
  }
}

/** What can be changed, in the order of the page, and what each is called */
const FIELD_NAMES = {
  photo: 'photo',
  name: 'name',
  experience: 'experience',
  location: 'city',
  availability: 'availability',
  bio: 'introduction',
  skills: 'skills',
  phone: 'phone number',
  resume: 'resume',
}

function isChanged(before, after) {
  if (Array.isArray(after)) return before.length !== after.length || after.some((skill) => !before.includes(skill))
  if (typeof after === 'string') return before.trim() !== after.trim()
  return true // a file that was chosen
}

/** The fields that are not the same any more */
export const changedFields = (saved, changes) =>
  Object.keys(FIELD_NAMES).filter((field) => field in changes && isChanged(saved[field], changes[field]))

export function changesText(fields) {
  const names = fields.map((field) => FIELD_NAMES[field])
  if (names.length > 3) return `You changed ${names.length} things`
  const last = names.pop()
  return `You changed your ${names.length > 0 ? `${names.join(', ')} and ${last}` : last}`
}

/** What has to be put right before the changes can be saved, or null */
export function findProblem(profile, fields, role) {
  if (!profile.name.trim()) return { field: 'name', message: 'Please fill in your name.' }
  if (fields.includes('bio') && profile.bio.trim().length > MAX_BIO_LENGTH) {
    return { field: 'bio', message: `Your introduction can have ${MAX_BIO_LENGTH} characters at most.` }
  }
  const most = mostSkills(role)
  if (fields.includes('skills') && profile.skills.length > most) {
    return { field: 'skills', message: `You can have ${most} skills at most. Please take some away.` }
  }
  return null
}

/** "Collaborator since December 2026" */
export function accountText(role, createdAt) {
  const kind = role === 'creator' ? 'Creator' : 'Collaborator'
  const date = new Date(createdAt)
  if (!createdAt || Number.isNaN(date.getTime())) return kind
  return `${kind} since ${date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`
}

// ---------- films ----------

/** "In production, Mumbai" */
export const factsOf = (status, location) => [sentence(status), upperFirst(location)].filter(Boolean).join(', ')

function teamNote(film) {
  const { needed, filled } = positions(film)
  const open = needed - filled
  if (needed === 0) return { note: 'No roles added yet' }
  if (open <= 0) return { note: 'Team complete' }
  if (!isRecruiting(film)) return { note: `${filled} of ${needed} filled` }
  return { note: `Needs ${open} more ${open === 1 ? 'person' : 'people'}`, hot: true }
}

/** One of a creator's own films, from a row of the database: what stands under its poster. `hot` is written in gold. */
export function toOwnFilm(row) {
  const film = { status: formatProjectStatus(row.status), rawRoles: row.roles || [] }
  return {
    id: row.id,
    title: row.title?.trim() || 'Untitled Project',
    poster: row.poster_url || null,
    ...teamNote(film),
    facts: factsOf(film.status, row.location),
  }
}

/** The same for a film somebody is on the team of, from joinedFilms() */
export function toCredit({ id, title, poster, role, status, location }) {
  return { id, title, poster, note: role, hot: true, facts: factsOf(status, location) }
}
