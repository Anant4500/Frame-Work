import { FILM_ROLE_CATEGORIES, canonicalizeRole, getRoleAliases, getRoleCategory } from '../../data/filmRoles.js'
import { formatProjectStatus } from '../project/projectRoleUtils.js'
import { DEFAULT_LOCATION_SUGGESTIONS } from '../../utils/projectDetailsFormatters.js'
import { shortRole, upperFirst } from '../home/cardText.js'

export const STATUSES = ['Open', 'In Production', 'Completed', 'Closed']
export const PAGE_SIZE = 6
export const NO_FILTERS = { q: '', loc: [], genre: [], role: [], status: [] }
const FILTER_KEYS = ['loc', 'genre', 'role', 'status']

/** A row from the database, in the shape the cards and filters use */
export function toProject(row) {
  return {
    id: row.id,
    title: row.title?.trim() || 'Untitled Project',
    logline: row.logline?.trim() || '',
    genre: row.genre?.trim() || '',
    location: upperFirst(row.location) || 'Remote',
    poster: row.poster_url || null,
    status: formatProjectStatus(row.status),
    createdAt: row.created_at,
    creator: row.creator?.name ? { name: upperFirst(row.creator.name), photo: row.creator.profile_photo_url || null } : null,
    roles: (row.roles || []).map((r) => r.role).filter(Boolean),
  }
}

/** "Pune" and "pune, maharashtra" give the choices Maharashtra and Pune */
export function locationOptions(projects) {
  const byKey = new Map()
  for (const project of projects) {
    for (const part of project.location.split(',')) {
      const name = upperFirst(part)
      if (name && !byKey.has(name.toLowerCase())) byKey.set(name.toLowerCase(), name)
    }
  }
  if (byKey.size === 0) return DEFAULT_LOCATION_SUGGESTIONS
  return [...byKey.values()].sort((a, b) => a.localeCompare(b))
}

function locationMatches(location, picked) {
  const place = location.toLowerCase()
  const wanted = picked.toLowerCase().trim()
  if (!wanted) return false
  return place === wanted || place.split(/[,/]+/).map((part) => part.trim()).includes(wanted) || place.includes(wanted)
}

/** "Production — Grip & Electric (Lighting)" is shown as "Grip & Electric" */
function groupName(category) {
  return category.replace(/^Production\s*—\s*/, '').replace(/\s*\([^)]*\)\s*$/, '')
}

/** The roles that projects ask for, grouped by department, narrowed by what was typed in the roles search */
export function roleGroups(projects, query = '') {
  const roles = new Set(projects.flatMap((project) => project.roles.map(canonicalizeRole).filter(Boolean)))
  const q = query.trim().toLowerCase()
  const groups = new Map([...FILM_ROLE_CATEGORIES.map((c) => [c.category, []]), ['Other Roles', []]])
  for (const role of roles) {
    if (q && !role.toLowerCase().includes(q) && !getRoleAliases(role).some((alias) => alias.toLowerCase().includes(q))) continue
    const category = getRoleCategory(role) || 'Other Roles'
    if (!groups.has(category)) groups.set(category, [])
    groups.get(category).push(role)
  }
  return [...groups]
    .filter(([, list]) => list.length > 0)
    .map(([category, list]) => ({ name: groupName(category), roles: list.sort((a, b) => a.localeCompare(b)) }))
}

export function matchesFilters(project, filters) {
  const q = filters.q.trim().toLowerCase()
  if (q && ![project.title, project.logline, project.genre, project.location, ...project.roles].some((text) => text.toLowerCase().includes(q))) {
    return false
  }
  if (filters.loc.length && !filters.loc.some((place) => locationMatches(project.location, place))) return false
  if (filters.genre.length && !filters.genre.some((genre) => genre.toLowerCase() === project.genre.toLowerCase())) return false
  if (filters.role.length && !project.roles.some((role) => filters.role.includes(canonicalizeRole(role)) || filters.role.includes(role))) {
    return false
  }
  if (filters.status.length && !filters.status.includes(project.status)) return false
  return true
}

/** Every picked filter, in the order of the menus */
export function pickedFilters(filters) {
  return FILTER_KEYS.flatMap((key) => filters[key].map((name) => ({ key, name })))
}

/**
 * The roles on a large card: the first one, the second if both fit, and how many more.
 * `mid` asks a narrow card to drop the second one.
 */
export function roleChips(roles) {
  const names = roles.map(shortRole)
  const together = (names[0] || '') + (names[1] || '')
  const two = names.length > 1 && together.length < 28
  return {
    first: names[0] || '',
    second: two ? names[1] : '',
    mid: two && together.length > 17,
    more: names.length - (two ? 2 : 1),
    moreAfterFirst: names.length - 1,
    all: names,
  }
}

/** "Sept 2026" */
export function formatMonth(iso) {
  const date = new Date(iso)
  if (!iso || Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
}

export const countText = (n, word = 'project') => `${n} ${word}${n === 1 ? '' : 's'}`
