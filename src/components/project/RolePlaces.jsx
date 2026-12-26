/**
 * How many places of a role are filled, in words and as a bar
 * @param filled - null when that could not be loaded; then `unknown` is shown
 */
export function RolePlaces({ needed, filled, unknown }) {
  return (
    <div className="manage-filled">
      {filled === null ? unknown : (
        <>
          {filled} of {needed} filled
          <span aria-hidden="true"><i style={{ width: `${Math.min(100, (filled / needed) * 100)}%` }} /></span>
        </>
      )}
    </div>
  )
}
