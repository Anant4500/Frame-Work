import { useLayoutEffect, useRef } from 'react'
import { placeOptions } from './optionGrid'

/**
 * The light window under a blank, with things to choose from
 * @param options - objects with value and name
 * @param active - the option that Enter takes, or -1
 * @param blankRef - the blank it belongs to
 * @param children - a line under the options
 */
export function Options({ id, label, options, active, chosen, blankRef, listRef, onActive, onChoose, children }) {
  const ref = useRef(null)

  // Again after every change: while somebody types, the words around the blank move
  useLayoutEffect(() => {
    const place = () => placeOptions(ref.current, blankRef.current)
    place()
    const observer = new ResizeObserver(place)
    observer.observe(ref.current.offsetParent)
    observer.observe(blankRef.current)
    window.visualViewport?.addEventListener('resize', place) // a phone's keyboard opens
    return () => {
      observer.disconnect()
      window.visualViewport?.removeEventListener('resize', place)
    }
  })

  useLayoutEffect(() => {
    if (active >= 0) listRef.current?.children[active]?.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  }, [active, listRef])

  return (
    // Pressing the mouse must not take the keyboard away from the blank
    <div className="blank-options" ref={ref} onMouseDown={(e) => e.preventDefault()}>
      {options.length > 0 && (
        <ul id={id} role="listbox" aria-label={label} ref={listRef}>
          {options.map((option, i) => (
            <li
              key={option.name}
              id={`${id}-${i}`}
              role="option"
              aria-selected={option.value === chosen}
              data-active={i === active || undefined}
              onMouseEnter={() => onActive(i)}
              onClick={() => onChoose(option.value)}
            >
              {option.name}
            </li>
          ))}
        </ul>
      )}
      {children && <p role="status">{children}</p>}
    </div>
  )
}
