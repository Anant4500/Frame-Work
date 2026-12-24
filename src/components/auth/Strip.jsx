/**
 * A few words on a coloured strip
 * @param good - for good news; otherwise something went wrong
 * @param old - it doesn't count any more. The words go, but their place stays: nothing moves under somebody who types.
 */
export function Strip({ good, old, ref, children }) {
  return (
    <div
      className="auth-strip"
      role={good ? 'status' : 'alert'}
      tabIndex={-1}
      ref={ref}
      data-good={good || undefined}
      data-old={old || undefined}
    >
      {children}
    </div>
  )
}
