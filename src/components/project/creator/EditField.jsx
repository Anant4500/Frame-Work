/** A label above whatever fills in the field `id`. `note` stands small beside the label. */
export function EditField({ id, label, note, className = '', children }) {
  return (
    <div className={`manage-field ${className}`}>
      <label htmlFor={id}>
        <span>{label}</span>
        {note && <small>{note}</small>}
      </label>
      {children}
    </div>
  )
}

/**
 * A text field that knows when it is the one to put right
 * @param problem - { field, message } or null
 * @param onChange - gets the new text
 */
export function EditText({ id, as: Element = 'input', problem, onChange, ...rest }) {
  const isWrong = problem?.field === id
  return (
    <Element
      id={id}
      type={Element === 'input' ? 'text' : undefined}
      aria-invalid={isWrong || undefined}
      aria-describedby={isWrong ? 'edit-problem' : undefined}
      onChange={(e) => onChange(e.target.value)}
      {...rest}
    />
  )
}

/** A list to choose from. A saved value that is no longer among the options stays possible. */
export function EditSelect({ id, label, options, empty, value, onChange }) {
  const all = value && !options.includes(value) ? [value, ...options] : options
  return (
    <select id={id} className="manage-select" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      {(empty || !value) && <option value="">{empty}</option>}
      {all.map((option) => <option key={option} value={option}>{option}</option>)}
    </select>
  )
}
