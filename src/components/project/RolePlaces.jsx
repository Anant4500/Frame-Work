/** More places than this are only written out, not drawn as circles */
const MOST_CIRCLES = 6

/**
 * How many places of a role are filled, as circles and in words
 * @param filled - null when that could not be loaded; then `unknown` is shown
 */
export function RolePlaces({ needed, filled, unknown }) {
  return (
    <span className="project-slots">
      {filled !== null && needed <= MOST_CIRCLES && Array.from({ length: needed }, (_, i) => (
        <i key={i} className={i < filled ? 'is-filled' : undefined} aria-hidden="true" />
      ))}
      {filled === null ? unknown : `${filled} of ${needed} filled`}
    </span>
  )
}
