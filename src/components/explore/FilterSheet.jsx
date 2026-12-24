import { useEffect, useRef } from 'react'
import { Chevron, PickedCount } from './FilterOptions'

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), summary, [tabindex]:not([tabindex="-1"])'

/**
 * Tablet and phone filters: a page over the whole screen. Escape or Close shuts it and puts the keyboard
 * back on the Filters button; Tab stays inside while it is open.
 * @param sections - [{ key, label, count, columns, startOpen, body }]
 */
export function FilterSheet({ sections, viewText, onClose, onClearAll }) {
  const sheetRef = useRef(null)
  const closeRef = useRef(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  })

  // Runs once while the sheet is open, so ticking boxes never moves the keyboard focus
  useEffect(() => {
    const opener = document.activeElement
    const scroll = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onCloseRef.current()
        return
      }
      if (e.key !== 'Tab' || !sheetRef.current) return
      const items = [...sheetRef.current.querySelectorAll(FOCUSABLE)].filter((el) => el.getClientRects().length > 0)
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && (document.activeElement === first || !sheetRef.current.contains(document.activeElement))) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    // At laptop width the sheet is hidden; left open, it would keep the page from scrolling
    const wide = window.matchMedia('(min-width: 1100px)')
    const handleWide = () => wide.matches && onCloseRef.current()
    document.addEventListener('keydown', handleKeyDown)
    wide.addEventListener('change', handleWide)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      wide.removeEventListener('change', handleWide)
      document.body.style.overflow = scroll
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus()
    }
  }, [])

  return (
    <div className="explore-sheet" role="dialog" aria-modal="true" aria-labelledby="explore-sheet-title" ref={sheetRef}>
      <header>
        <h2 id="explore-sheet-title">Filters</h2>
        <button type="button" className="site-button site-button--line" onClick={onClose} ref={closeRef}>Close</button>
      </header>
      <div className="explore-sheet-body">
        {sections.map((section) => (
          <details key={section.key} open={section.startOpen}>
            <summary>
              {section.label}
              <PickedCount n={section.count} />
              <Chevron size={14} />
            </summary>
            <div className={section.columns ? 'explore-sheet-options is-columns' : 'explore-sheet-options'}>
              {section.body}
            </div>
          </details>
        ))}
      </div>
      <footer>
        <button type="button" className="site-button site-button--line" onClick={onClearAll}>Clear All Filters</button>
        <button type="button" className="site-button" onClick={onClose}>{viewText}</button>
      </footer>
    </div>
  )
}
