/**
 * Large text to type into, with a line under it. It becomes taller as the text gets longer.
 * @param hint - shown while it is empty; gone as soon as somebody clicks into it
 * @param count - how much of the space is used, such as "58 of 90"
 * @param problem - what has to be put right, or undefined
 */
export function FilmText({ id, className, label, hint, count, value, problem, onChange, ...rest }) {
  return (
    <div className={`film-field ${className}`}>
      <div className="film-label">
        <label htmlFor={id}>{label}</label>
        {count && <span>{count}</span>}
      </div>
      {/* The CSS lays the same text under the field, so that the field becomes just as tall */}
      <div className="film-text" data-text={value || hint}>
        <textarea
          id={id}
          rows={1}
          placeholder={hint}
          value={value}
          aria-required="true"
          aria-invalid={Boolean(problem) || undefined}
          aria-describedby={problem ? `${id}-problem` : undefined}
          onChange={(e) => onChange(e.target.value)}
          {...rest}
        />
      </div>
      {problem && <p className="film-problem" id={`${id}-problem`}>{problem}</p>}
    </div>
  )
}
