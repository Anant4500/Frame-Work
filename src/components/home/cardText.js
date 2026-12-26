/** People type "pune" or "rushikesh"; show "Pune" and "Rushikesh" */
export function upperFirst(text) {
  const trimmed = text?.trim() || ''
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1)
}

/** "Director of Photography (DP) / Cinematographer" is too long for a card; "Director of Photography" fits */
export function shortRole(role) {
  return role.replace(/\s*\([^)]*\)/g, '').split(' / ')[0]
}

/** The first two open roles, or one when two would not fit on a card, and how many `more` there are */
export function summarizeRoles(roles) {
  const names = (roles || []).map((r) => r.role).filter(Boolean).map(shortRole)
  const pair = names.slice(0, 2).join(', ')
  const shown = pair.length <= 30 ? pair : names[0]
  return { shown, more: Math.max(0, names.length - (shown === pair ? 2 : 1)) }
}

/** The rows whose ids are in `ids`, in that order; ids that no longer exist are left out */
export function inOrder(rows, ids) {
  return ids.map((id) => rows.find((row) => row.id === id)).filter(Boolean)
}

/**
 * Chooses who appears under "Meet the talent" from the newest creators: people with a photo first,
 * and someone with two accounts (same name and place) only once.
 */
export function pickTalent(people, count) {
  const seen = new Set()
  return [...people]
    .sort((a, b) => Boolean(b.profile_photo_url) - Boolean(a.profile_photo_url))
    .filter((person) => {
      const key = `${person.name}|${person.location}`.toLowerCase()
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .slice(0, count)
}
