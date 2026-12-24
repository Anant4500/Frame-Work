// The little window with options under a blank: how the arrow keys move in it, and where it stands

/**
 * The option an arrow key leads to. Options stand in rows of `columns`, filled from left to right.
 * @param active - where the keyboard is now, or -1 for nowhere
 * @returns the new place, or null when the key does nothing here
 */
export function moveInGrid(key, active, count, columns) {
  if (count === 0) return null
  const last = count - 1
  if (active < 0) return key === 'ArrowDown' ? 0 : null
  switch (key) {
    case 'ArrowRight':
      return Math.min(active + 1, last)
    case 'ArrowLeft':
      return Math.max(active - 1, 0)
    case 'ArrowDown':
      if (active + columns <= last) return active + columns
      // The row below may be shorter
      return Math.floor(active / columns) < Math.floor(last / columns) ? last : active
    case 'ArrowUp':
      return active - columns >= 0 ? active - columns : active
    case 'Home':
      return 0
    case 'End':
      return last
    default:
      return null
  }
}

export const columnsOf = (list) => getComputedStyle(list).gridTemplateColumns.split(' ').length

const GAP = 12
const EDGE = 10

/**
 * Puts the window under the blank, or above it when there is more room, and never outside the sentence's width
 * @param options - the window; it stands inside the sentence, which is positioned
 */
export function placeOptions(options, blank) {
  const sentence = options.offsetParent
  if (!sentence) return
  const at = blank.getBoundingClientRect()
  const area = sentence.getBoundingClientRect()
  const view = window.visualViewport // smaller than the window while a phone's keyboard is open
  const top = view?.offsetTop || 0
  const bottom = top + (view?.height || window.innerHeight)
  options.style.maxHeight = ''
  const below = bottom - at.bottom - GAP - EDGE
  const above = at.top - top - GAP - EDGE
  const isAbove = options.offsetHeight > below && above > below
  options.style.maxHeight = `${Math.max(120, Math.floor(isAbove ? above : below))}px`
  const left = Math.max(0, Math.min(at.left - area.left, area.width - options.offsetWidth))
  options.style.left = `${left}px`
  options.style.top = `${isAbove ? at.top - area.top - GAP - options.offsetHeight : at.bottom - area.top + GAP}px`
}
