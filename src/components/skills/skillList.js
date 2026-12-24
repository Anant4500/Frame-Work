// Which skills there are to pick from. No React here, so it can be tested alone.
import {
  ALL_COLLABORATOR_SKILLS, COLLABORATOR_SKILL_GROUPS, CREATOR_DISCIPLINES, MAX_COLLABORATOR_SKILLS, MAX_CREATOR_SKILLS,
} from '../../data/profileSkills.js'

export const mostSkills = (role) => (role === 'creator' ? MAX_CREATOR_SKILLS : MAX_COLLABORATOR_SKILLS)

const offeredSkills = (role) => (role === 'creator' ? CREATOR_DISCIPLINES : ALL_COLLABORATOR_SKILLS)

/** The ones that are not in our list; a profile may have them from long ago */
export const unknownSkills = (role, skills) => skills.filter((skill) => !offeredSkills(role).includes(skill))

export const EVERY_SKILL = 'All'

/** Creators have a short list, so only collaborators can go through theirs by department */
export const skillGroups = (role) => (role === 'creator' ? [] : COLLABORATOR_SKILL_GROUPS.map(({ department }) => department))

/**
 * The skills to pick from
 * @param first - the ones that stand before all others
 * @param group - a department or EVERY_SKILL; a search looks through all of them
 */
export function findSkills({ role, first, group, search }) {
  const all = [...new Set([...first, ...offeredSkills(role)])]
  const wanted = search.trim().toLowerCase()
  if (wanted) return all.filter((skill) => skill.toLowerCase().includes(wanted))
  return COLLABORATOR_SKILL_GROUPS.find(({ department }) => department === group)?.skills || all
}
