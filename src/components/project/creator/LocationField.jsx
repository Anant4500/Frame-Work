import { useEffect, useRef, useState } from 'react'
import { suggestLocations, unknownPlace, withLocation } from '../locationSuggestions'
import { EditText } from './EditField'

/** Where the film is made: one place or several, with well-known cities to pick while typing. Any other place is fine too. */
export function LocationField({ id, value, problem, onChange }) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1) // the suggestion the arrow keys are on
  const listRef = useRef(null)
  const cities = suggestLocations(value)
  const unknown = unknownPlace(value)
  const listId = `${id}-suggestions`

  const show = (index = -1) => {
    setOpen(true)
    setActive(index)
  }
  const hide = () => {
    setOpen(false)
    setActive(-1)
  }

  useEffect(() => {
    if (active >= 0) listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const choose = (city) => {
    onChange(withLocation(value, city))
    hide()
  }

  const clear = () => {
    onChange('')
    document.getElementById(id).focus()
    hide()
  }

  const handleKeyDown = (e) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key]
    if (step && cities.length > 0) {
      e.preventDefault()
      if (!open) show(0)
      else if (active === -1) setActive(step === 1 ? 0 : cities.length - 1)
      else setActive((active + step + cities.length) % cities.length)
    } else if (open && e.key === 'Enter' && active >= 0) {
      e.preventDefault()
      choose(cities[active])
    } else if (open && e.key === 'Escape') {
      e.preventDefault() // closes the list, not the whole window
      hide()
    } else if (e.key === 'Tab') {
      hide()
    }
  }

  return (
    <div className="manage-location" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && hide()}>
      <EditText
        id={id}
        required
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open && cities.length > 0}
        aria-controls={listId}
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        placeholder="e.g. Mumbai, Pune or Remote"
        value={value}
        problem={problem}
        onFocus={() => show()}
        onClick={() => show()}
        onKeyDown={handleKeyDown}
        onChange={(text) => {
          onChange(text)
          show()
        }}
      />
      {value && <button type="button" aria-label="Clear location" onClick={clear}>×</button>}
      {open && cities.length > 0 && (
        // Pressing the mouse must not take the keyboard away from the field
        <ul id={listId} role="listbox" aria-label="Suggested places" ref={listRef} onMouseDown={(e) => e.preventDefault()}>
          {cities.map((city, i) => (
            <li
              key={city}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onClick={() => choose(city)}
              onMouseEnter={() => setActive(i)}
            >
              {city}
            </li>
          ))}
        </ul>
      )}
      {open && unknown && <p role="status">“{unknown}” is not in our list. It will be saved as you typed it.</p>}
    </div>
  )
}
