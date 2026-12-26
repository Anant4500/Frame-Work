/** What a part of the page says when it has nothing to show, with a button for what to do about it */
export function ManageBlank({ title, text, children }) {
  return (
    <div className="manage-blank" role="status">
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {children}
    </div>
  )
}

/** Grey stand-ins while a list loads */
export function ManageWaiting({ label }) {
  return (
    <div className="manage-waiting" role="status" aria-label={label}>
      <span className="mine-waiting" />
      <span className="mine-waiting" />
      <span className="mine-waiting" />
    </div>
  )
}
