// What a public profile says, kept apart from how it looks. No React here, so it can be tested alone.
import { summarizeRoles, upperFirst } from '../home/cardText.js'
import { factsOf, toCredit } from '../me/profilePage.js'
import { joinedFilms } from '../mine/minePage.js'
import { isRecruiting } from '../project/projectPage.js'
import { formatProjectStatus, getRoleOccupancy } from '../project/projectRoleUtils.js'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Anything else in the address can't be somebody's profile */
export const isProfileId = (id) => UUID.test(id || '')

/** The person, from a row of the database */
export function toPerson(row) {
  const isCreator = (row.role || '').toUpperCase() === 'CREATOR'
  return {
    id: row.id,
    role: isCreator ? 'creator' : 'collaborator',
    name: upperFirst(row.name) || 'Filmmaker',
    photo: row.profile_photo_url || null,
    bio: row.bio?.trim() || '',
    location: upperFirst(row.location),
    // Only for people who look for work
    experience: isCreator ? '' : upperFirst(row.experience_level?.toLowerCase()),
    availability: isCreator ? '' : upperFirst(row.availability?.toLowerCase()),
  }
}

/** "Professional level, based in Mumbai." after what they said about their availability, if anything */
export function aboutLine({ role, experience, location }) {
  const parts = role === 'creator'
    ? [location && `filmmaker based in ${location}`]
    : [experience && `${experience} level`, location && `based in ${location}`]
  const line = upperFirst(parts.filter(Boolean).join(', '))
  return line && `${line}.`
}

/** A long name, or one with a long word in it, gets smaller letters */
export function nameSize(name) {
  const longestWord = Math.max(...name.split(/[\s-]+/).map((word) => word.length))
  if (longestWord > 13 || name.length > 40) return 'small'
  return longestWord > 9 || name.length > 22 ? 'medium' : 'large'
}

/** Whether the person needs a wider column: a very long name, place or list of skills */
export const isWordy = (person, skills) =>
  nameSize(person.name) === 'small' || aboutLine(person).length > 60 || (skills || []).join(', ').length > 110

/** The type sizes an introduction may have, largest first; a short one is written larger */
export const introSizes = (bio) => (bio.length <= 110 ? ['large', 'normal', 'small'] : ['normal', 'small'])

// ---------- films ----------

/** The roles a film still needs somebody for: "Needs Editor, Gaffer and 4 more" */
function neededNote(film) {
  if (!isRecruiting(film) || film.rawRoles.length === 0) return {}
  const open = film.rawRoles.filter((role) => !getRoleOccupancy(role).isFilled)
  if (open.length === 0) return { note: 'Team complete' }
  const { shown, more } = summarizeRoles(open)
  return { note: `Needs ${shown}${more > 0 ? ` and ${more} more` : ''}`, hot: true }
}

/** One of a creator's films, from a row of the database: what stands under its poster. `hot` is written in gold. */
export function toPublicFilm(row) {
  const film = { status: formatProjectStatus(row.status), rawRoles: row.roles || [] }
  return {
    id: row.id,
    title: row.title?.trim() || 'Untitled Project',
    poster: row.poster_url || null,
    ...neededNote(film),
    facts: factsOf(film.status, row.location),
  }
}

/** The films a collaborator is on the team of, from the rows of get_public_profile_credits, which are newest first */
export function toPublicCredits(rows) {
  const accepted = rows.map((row) => ({
    status: 'accepted',
    role: row.role_name || 'Collaborator',
    film: {
      id: row.project_id,
      title: row.project_title?.trim() || 'Untitled Project',
      poster: row.project_poster_url || null,
      status: formatProjectStatus(row.project_status),
      location: row.project_location,
    },
  }))
  return joinedFilms(accepted).map(toCredit)
}

/** How many posters stand beside each other. Never leaves one alone in the last row of a longer list, if it can. */
export function shelfColumns(count) {
  if (count === 0) return 3 // empty frames
  if (count <= 3) return count
  return count % 3 === 1 ? 4 : 3
}

/** "Films with Meera Shah"; only the first name when all of it would be long */
export function filmsTitle({ role, name }) {
  return `Films ${role === 'creator' ? 'by' : 'with'} ${name.length <= 22 ? name : name.split(/\s+/)[0]}`
}

/** @param films - null when they could not be loaded */
export function filmsCount(role, films) {
  if (!films) return ''
  if (films.length === 0) return 'None yet'
  const word = role === 'creator' ? 'project' : 'credit'
  return `${films.length} ${films.length === 1 ? word : `${word}s`}`
}
