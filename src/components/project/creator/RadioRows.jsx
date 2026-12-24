import './RadioRows.css'

/**
 * One choice out of a few, each on its own line with a short explanation
 * @param name - the ids of the choices are `${name}-${value}`
 * @param options - objects with value, name and text
 * @param renderEnd - what stands at the end of a line, if anything
 */
export function RadioRows({ name, label, options, value, onChange, renderEnd }) {
  return (
    <div className="manage-choices" role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <label key={option.value}>
          <input
            type="radio"
            name={name}
            id={`${name}-${option.value}`}
            value={option.value}
            checked={option.value === value}
            data-focus-first={option.value === value || undefined}
            onChange={() => onChange(option.value)}
          />
          <span>
            <strong>{option.name}</strong>
            <small>{option.text}</small>
          </span>
          {renderEnd?.(option)}
        </label>
      ))}
    </div>
  )
}
