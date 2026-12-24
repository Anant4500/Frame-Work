// A film that is not published yet: what the Create Project page knows, says and checks.
// It has the same shape as the draft of the Edit Project window. No React here, so it can be tested alone.
import { FILM_ROLE_CATEGORIES, filterRolesCatalog, getRoleCategory } from '../../data/filmRoles.js'
import { addRole, amount, isBadAmount, isOldYear, toProjectRow } from '../project/creator/editDraft.js'

export const NO_FILM = {
  title: '',
  logline: '',
  description: '',
  genre: '',
  location: '',
  format: '',
  shootStart: '',
  shootEnd: '',
  language: '',
  budgetMin: '',
  budgetMax: '',
  target: '',
  tags: [],
  tagText: '', // typed, but not added yet
  roles: [],
  scriptVisibility: 'ACCEPTED_TEAM',
  posterFile: null,
  scriptFile: null,
}

export const READERS = [
  { value: 'ACCEPTED_TEAM', name: 'Only your team', text: 'People you have accepted' },
  { value: 'APPLICANTS', name: 'Your team and applicants', text: 'Anyone who has applied can read it too' },
  { value: 'PUBLIC', name: 'Everyone', text: 'Anyone who can see this project' },
]

/** What an empty blank asks for */
export const HINTS = {
  format: 'film type',
  genre: 'genre',
  language: 'language',
  location: 'city',
  shootStart: 'start date',
  shootEnd: 'end date',
  budgetMin: '₹ minimum',
  budgetMax: '₹ maximum',
  target: 'festival or audience',
}

// ---------- the words in the sentence ----------

export const article = (word) => (/^[aeiou]/i.test(word) ? 'an' : 'a')

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "2027-01-12" as "12 Jan 2027"; without the year when that is this year */
export function dayWords(date, today = new Date()) {
  const [year, month, day] = date.split('-').map(Number)
  if (!year || !MONTHS[month - 1] || !day) return ''
  return `${day} ${MONTHS[month - 1]}${year === today.getFullYear() ? '' : ` ${year}`}`
}

/** "500000" as "₹5,00,000". What is not an amount stays as it was typed. */
export function budgetWords(text) {
  const number = amount(text)
  if (number === null) return ''
  return isBadAmount(number) ? text.trim() : `₹${number.toLocaleString('en-IN')}`
}

// ---------- what has to be put right ----------

/**
 * Everything that keeps this film from being published, in the order of the page
 * @returns {{ field: string, name: string, message: string, missing: boolean }[]}
 *   `field` is the id of the control, `name` is how a sentence calls it
 */
export function findProblems(film) {
  const problems = []
  const missing = (field, name, message) => problems.push({ field, name, message, missing: true })
  const wrong = (field, name, message) => problems.push({ field, name, message, missing: false })

  if (!film.title.trim()) missing('film-title', 'a name', 'Your film needs a name.')
  if (!film.logline.trim()) missing('film-logline', 'one line about the film', 'Describe your film in one line.')
  if (!film.description.trim()) missing('film-description', 'the story', 'Tell people what happens in your film.')

  if (!film.genre) missing('film-genre', 'the genre', 'Choose a genre.')
  if (!film.location.replace(/,/g, '').trim()) missing('film-location', 'the city', 'Tell people which city you are shooting in.')
  if (isOldYear(film.shootStart)) {
    wrong('film-shootStart', 'the start date', 'Write the year of the start date in full, like 2027.')
  }
  if (isOldYear(film.shootEnd)) {
    wrong('film-shootEnd', 'the end date', 'Write the year of the end date in full, like 2027.')
  } else if (film.shootStart && film.shootEnd && film.shootEnd < film.shootStart) {
    wrong('film-shootEnd', 'the end date', 'The end date is before the start date.')
  }
  const min = amount(film.budgetMin)
  const max = amount(film.budgetMax)
  if (isBadAmount(min)) wrong('film-budgetMin', 'the lowest budget', 'Write the lowest budget in numbers, like 100000.')
  if (isBadAmount(max)) wrong('film-budgetMax', 'the highest budget', 'Write the highest budget in numbers, like 500000.')
  else if (!isBadAmount(min) && min !== null && max !== null && max < min) {
    wrong('film-budgetMax', 'the budget', 'The highest budget is less than the lowest.')
  }

  if (film.roles.length === 0) missing('film-find-role', 'at least one role', 'Add at least one role, so that people can join.')
  return problems
}

const COUNTS = ['One thing is', 'Two things are', 'Three things are', 'Four things are', 'Five things are', 'Six things are']

const listWords = (words) => {
  if (words.length < 3) return words.join(' and ')
  return `${words.slice(0, -1).join(', ')}, and ${words.at(-1)}`
}

/** "Two things are missing before you can publish: a name and the city." */
export function problemSummary(problems) {
  const missing = problems.filter((problem) => problem.missing).map((problem) => problem.name)
  const wrong = problems.filter((problem) => !problem.missing).map((problem) => problem.name)
  return [
    missing.length > 0 && `${COUNTS[missing.length - 1]} missing before you can publish: ${listWords(missing)}.`,
    wrong.length > 0 && `Please check ${listWords(wrong)}.`,
  ].filter(Boolean).join(' ')
}

// ---------- roles ----------

const DEPARTMENTS = {
  'Development & Pre-Production': 'Pre-Production',
  'Production — Direction & Management': 'Direction',
  'Production — Grip & Electric (Lighting)': 'Lighting',
  'Production — Art Department': 'Art',
  'Production — Wardrobe, Hair & Makeup': 'Costume, Hair & Makeup',
  'Production — Specialized & Support': 'Support',
  'Post-Production': 'Post',
  'Cast & Performance': 'Cast',
}

/** The department in a word or two */
export function departmentOf(roleName) {
  const category = getRoleCategory(roleName) || ''
  return DEPARTMENTS[category] || category.replace('Production — ', '')
}

/** The roles most films look for, offered first */
export const COMMON_ROLES = [
  'Director of Photography (DP) / Cinematographer',
  'Editor',
  'Gaffer',
  'Production Designer',
  'Costume Designer',
  'Key Makeup Artist',
  'Sound Designer',
  'Actor',
  'Production Sound Mixer',
  'First Assistant Director (1st AD)',
  'Writer',
  'Compositor / VFX Artist',
  'Composer',
  'Colorist',
]

export const ALL_ROLES = FILM_ROLE_CATEGORIES.flatMap(({ roles }) => roles.map((role) => role.name))

const MOST_SUGGESTIONS = 12

const isAdded = (film, name) => film.roles.some((role) => role.name === name)

/** Roles that are not added yet, the common ones first */
export const suggestRoles = (film) =>
  [...new Set([...COMMON_ROLES, ...ALL_ROLES])]
    .filter((name) => !isAdded(film, name))
    .slice(0, MOST_SUGGESTIONS)
    .map((name) => ({ id: name, added: false }))

/** Every role that matches, those with the words in their own name first. Added ones stay, marked. */
export function findRoles(film, search) {
  const typed = search.trim().toLowerCase()
  const rank = (name) => [name.toLowerCase().startsWith(typed), name.toLowerCase().includes(typed)].indexOf(true)
  const names = filterRolesCatalog(FILM_ROLE_CATEGORIES, typed).flatMap(({ roles }) => roles.map((role) => role.name))
  const order = (name) => (rank(name) === -1 ? 2 : rank(name))
  return names.sort((a, b) => order(a) - order(b)).map((name) => ({ id: name, added: isAdded(film, name) }))
}

const NEW_PROJECT = { rawRoles: [], applicants: [] }

/** Adds a role with one place for an Intermediate; a role that is already there is not added again */
export const addNewRole = (film, name) => addRole(film, name, NEW_PROJECT)

// ---------- the last screen and publishing ----------

/** "Horror, Mumbai. Looking for 4 people." */
export function filmLine(film) {
  const people = film.roles.reduce((sum, role) => sum + role.needed, 0)
  const about = [film.genre, film.location.trim()].filter(Boolean).join(', ')
  return [
    about && `${about}.`,
    people > 0 && `Looking for ${people} ${people === 1 ? 'person' : 'people'}.`,
  ].filter(Boolean).join(' ')
}

/** The film as a row of the projects table. The poster and script are added once they are uploaded. */
export const toNewRow = (film, creatorId) => ({
  ...toProjectRow(film, NEW_PROJECT),
  creator_id: creatorId,
  timeline: null,
  status: 'OPEN',
})

export const toNewRoles = (film, projectId) =>
  film.roles.map((role) => ({
    project_id: projectId,
    role: role.name,
    positions_needed: role.needed,
    positions_filled: 0,
    experience_level: role.level,
  }))
