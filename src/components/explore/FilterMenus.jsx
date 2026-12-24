import { useEffect, useRef } from 'react'
import { Chevron, PickedCount } from './FilterOptions'

/**
 * Laptop filters: a button per filter that opens its list below it. One list is open at a time; it closes
 * with Escape, a click anywhere else, or tabbing away.
 * @param sections - [{ key, label, count, wide: '' | 'two' | 'big', body }]
 */
export function FilterMenus({ sections, open, onOpen }) {
  const rootRef = useRef(null)

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e) => {
      if (e.key !== 'Escape') return
      onOpen(null)
      rootRef.current?.querySelector(`[data-filter="${open}"] > button`)?.focus()
    }
    // Below laptop width these menus are hidden; one left open would still catch clicks
    const narrow = window.matchMedia('(max-width: 1099px)')
    const handleNarrow = () => narrow.matches && onOpen(null)
    document.addEventListener('keydown', handleKeyDown)
    narrow.addEventListener('change', handleNarrow)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      narrow.removeEventListener('change', handleNarrow)
    }
  }, [open, onOpen])

  const closeOnLeave = (e) => {
    if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) onOpen(null)
  }

  return (
    <div className="explore-menus" ref={rootRef}>
      {sections.map((section) => (
        <div key={section.key} className="explore-menu" data-filter={section.key} onBlur={closeOnLeave}>
          <button
            type="button"
            aria-expanded={open === section.key}
            onClick={() => onOpen(open === section.key ? null : section.key)}
          >
            {section.label}
            <PickedCount n={section.count} />
            <Chevron />
          </button>
          {open === section.key && (
            <div
              className={section.wide ? `explore-pop explore-pop--${section.wide}` : 'explore-pop'}
              role="group"
              aria-label={section.label}
            >
              {section.body}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
