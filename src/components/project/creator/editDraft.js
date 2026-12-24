// The Edit Project window works on a draft: a copy of the project that is only saved with "Save Changes".
// Everything that can be decided without the database is here. No React, so it can be tested alone.
import { MAX_TAGS, normalizeTags, validateNewTag } from '../../../utils/projectDetailsFormatters.js'
import { getRoleOccupancy } from '../projectRoleUtils.js'

export const LEVELS = ['Beginner', 'Student', 'Intermediate', 'Professional']
export const MOST_TITLE_LETTERS = 100
export const MOST_LOGLINE_LETTERS = 90
export const MOST_STORY_LETTERS = 1000 // spaces and new lines are free

export const SCRIPT_READERS = [
  { value: 'ACCEPTED_TEAM', name: 'Accepted Team Only', text: 'Only confirmed team members can view.' },
  { value: 'APPLICANTS', name: 'Applicants & Team', text: 'Pending & accepted applicants can view.' },
  { value: 'PUBLIC', name: 'Anyone Viewing Project', text: 'Public to anyone viewing the project.' },
]

const numberText = (value) => (value == null ? '' : String(value))

const toDraftRole = (role, applicants) => {
  const filled = getRoleOccupancy(role, applicants, { isCreator: true }).acceptedCount || 0
  return {
    id: role.id,
    name: role.role,
    level: role.experience_level || '',
    needed: Math.max(1, filled, Number(role.positions_needed) || 1),
    filled,
  }
}

export function toDraft(project) {
  return {
    title: project.title,
    logline: project.logline,
    description: project.description,
    genre: project.genre,
    location: project.location,
    format: project.format || '',
    shootStart: project.shoot_start_date || '',
    shootEnd: project.shoot_end_date || '',
    language: project.language || '',
    budgetMin: numberText(project.budget_min),
    budgetMax: numberText(project.budget_max),
    clearOldBudget: false,
    target: project.target || '',
    tags: [...project.tags],
    tagText: '', // typed, but not added yet
    scriptVisibility: project.script_visibility,
    posterFile: null,
    scriptFile: null,
    roles: project.rawRoles.map((role) => toDraftRole(role, project.applicants)),
  }
}

// ---------- the story ----------

export const storyLetters = (text) => text.replace(/\s/g, '').length

/** Cuts a story that has become too long, without touching its spaces */
export function limitStory(text) {
  let letters = 0
  for (let i = 0; i < text.length; i++) {
    if (/\s/.test(text[i])) continue
    letters += 1
    if (letters > MOST_STORY_LETTERS) return text.slice(0, i)
  }
  return text
}

// ---------- the budget ----------

/** Early projects have one amount instead of a range. It is kept until the creator clears it or enters a range. */
export function oldBudget(project) {
  const { budget, budget_min: min, budget_max: max } = project
  const isAmount = budget != null && budget !== '' && !Number.isNaN(Number(budget))
  return isAmount && min == null && max == null ? Number(budget) : null
}

// ---------- tags ----------

/** Adds the typed tag. `problem` says why it can't be added. */
export function addTypedTag(draft) {
  if (!draft.tagText.trim()) return { draft: { ...draft, tagText: '' } }
  const { valid, error, tag } = validateNewTag(draft.tagText, draft.tags)
  if (!valid) return { draft, problem: { part: 'details', field: 'edit-tag', message: error } }
  return { draft: { ...draft, tags: [...draft.tags, tag], tagText: '' } }
}

export const hasMostTags = (draft) => draft.tags.length >= MAX_TAGS

// ---------- roles ----------

const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase()

export const hasRole = (draft, name) => draft.roles.some((role) => sameName(role.name, name))

/** A role that was just removed comes back as it was, together with the people who applied for it */
export function addRole(draft, name, project) {
  if (hasRole(draft, name)) return draft
  const removed = project.rawRoles.find((role) => sameName(role.role, name))
  const role = removed
    ? toDraftRole(removed, project.applicants)
    : { id: null, name, level: 'Intermediate', needed: 1, filled: 0 }
  return { ...draft, roles: [...draft.roles, role] }
}

export const changeRole = (draft, index, change) => ({
  ...draft,
  roles: draft.roles.map((role, i) => (i === index ? { ...role, ...change } : role)),
})

export const removeRole = (draft, index) => ({ ...draft, roles: draft.roles.filter((_, i) => i !== index) })

export const fewestPlaces = (role) => Math.max(1, role.filled)

/** What has to change in the database for the project to have the roles of the draft */
export function roleChanges(draft, project) {
  const before = new Map(project.rawRoles.map((role) => [role.id, role]))
  const kept = draft.roles.filter((role) => role.id !== null)
  return {
    removed: [...before.keys()].filter((id) => !kept.some((role) => role.id === id)),
    changed: kept.filter((role) => {
      const old = before.get(role.id)
      return !old || (Number(old.positions_needed) || 1) !== role.needed || (old.experience_level || '') !== role.level
    }),
    added: draft.roles.filter((role) => role.id === null),
  }
}

// ---------- files ----------

const MB = 1024 * 1024
const EMPTY_FILE = 'This file is empty. Please choose another one.'

/** Why this file can't be the poster, or an empty text */
export function posterProblem(file) {
  const isPicture = ['image/jpeg', 'image/png', 'image/webp'].includes(file.type) && /\.(jpe?g|png|webp)$/i.test(file.name)
  if (!isPicture) return 'Poster must be a JPG, PNG, or WebP image.'
  if (file.size === 0) return EMPTY_FILE
  return file.size > 10 * MB ? 'Poster must be 10 MB or smaller.' : ''
}

export function scriptProblem(file) {
  const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name)
  if (!isPdf) return 'Script must be a PDF file.'
  if (file.size === 0) return EMPTY_FILE
  return file.size > 25 * MB ? 'Script must be 25 MB or smaller.' : ''
}

export const fileSize = ({ size }) => (size < MB / 10 ? `${Math.ceil(size / 1024)} KB` : `${(size / MB).toFixed(1)} MB`)

/** Where an uploaded poster is kept, from its public address. Null for anything this creator did not upload. */
export function posterStoragePath(posterUrl, creatorId) {
  const folder = '/storage/v1/object/public/project-posters/'
  if (!posterUrl || !creatorId) return null
  try {
    const { pathname } = new URL(posterUrl.trim(), 'https://none.invalid')
    const start = pathname.indexOf(folder)
    const path = decodeURIComponent(start === -1 ? posterUrl.trim() : pathname.slice(start + folder.length))
    return path.startsWith(`${creatorId}/`) ? path : null
  } catch {
    return null
  }
}

// ---------- checking and saving ----------

/** People write amounts as "5,00,000" or "₹ 500000" */
export const amount = (text) => {
  const digits = text.replace(/[\s,₹]/g, '')
  return digits === '' ? null : Number(digits)
}

/** "27" typed for the year makes a date in the year 27 */
export const isOldYear = (date) => date !== '' && date < '2000'

export const isBadAmount = (number) => number !== null && !(Number.isFinite(number) && number >= 0)

/** The first thing that has to be put right, with the part of the window and the field it is in, or null */
export function checkDraft(draft) {
  const problem = (part, field, message) => ({ part, field, message })

  if (!draft.title.trim()) return problem('story', 'edit-title', 'Project title is required.')
  if (!draft.logline.trim()) return problem('story', 'edit-logline', 'Logline is required.')
  if (draft.logline.length > MOST_LOGLINE_LETTERS) return problem('story', 'edit-logline', 'Logline must be 90 characters or less.')
  if (!draft.description.trim()) return problem('story', 'edit-description', 'Description is required.')
  if (storyLetters(draft.description) > MOST_STORY_LETTERS) {
    return problem('story', 'edit-description', 'Description must be 1000 characters or less, excluding spaces.')
  }

  if (!draft.location.trim()) return problem('details', 'edit-location', 'Location is required.')
  if (isOldYear(draft.shootStart)) return problem('details', 'edit-shoot-start', 'Write the year of the start date in full, like 2027.')
  if (isOldYear(draft.shootEnd)) return problem('details', 'edit-shoot-end', 'Write the year of the end date in full, like 2027.')
  if (draft.shootStart && draft.shootEnd && draft.shootEnd < draft.shootStart) {
    return problem('details', 'edit-shoot-end', 'Shoot end date must not be earlier than start date.')
  }
  const min = amount(draft.budgetMin)
  const max = amount(draft.budgetMax)
  if (isBadAmount(min)) return problem('details', 'edit-budget-min', 'Minimum budget must be a valid positive number.')
  if (isBadAmount(max)) return problem('details', 'edit-budget-max', 'Maximum budget must be a valid positive number.')
  if (min !== null && max !== null && max < min) {
    return problem('details', 'edit-budget-max', 'Maximum budget must not be less than minimum budget.')
  }

  const short = draft.roles.find((role) => role.needed < fewestPlaces(role))
  if (short) {
    return problem('roles', null, `You already have ${short.filled} accepted for “${short.name}”, so it needs at least ${short.filled} places.`)
  }
  return null
}

/** The draft as a row of the projects table. The poster and script are added once they are uploaded. */
export function toProjectRow(draft, project) {
  const min = amount(draft.budgetMin)
  const max = amount(draft.budgetMax)
  return {
    title: draft.title.trim(),
    logline: draft.logline.trim(),
    description: draft.description.trim(),
    genre: draft.genre || null,
    location: draft.location.trim(),
    format: draft.format || null,
    shoot_start_date: draft.shootStart || null,
    shoot_end_date: draft.shootEnd || null,
    language: draft.language.trim() || null,
    budget_min: min,
    budget_max: max,
    budget: min === null && max === null && !draft.clearOldBudget ? oldBudget(project) : null,
    target: draft.target.trim() || null,
    tags: normalizeTags(draft.tags),
    script_visibility: draft.scriptVisibility,
  }
}
