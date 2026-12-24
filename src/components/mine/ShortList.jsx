import { useLayoutEffect, useRef, useState } from 'react'
import { useRoom } from '../../hooks/useRoom'
import './ShortList.css'

/**
 * As many rows as the screen has room for, and a button under them for the rest
 * @param items - objects with an id; keep it the same array between renders
 * @param seeAll - what the button says
 * @param older - for a list that is loaded in parts: a button for the next part, once all the rows there are can be seen.
 *   { load, state }, where load() returns whether it worked and state is null, 'busy' or 'failed'
 * @param children - anything that should stand beside that button
 */
export function ShortList({ className, items, renderItem, seeAll, older, children }) {
  const [open, setOpen] = useState(false)
  const listRef = useRef(null)
  const wasOpen = useRef(false)
  const { rows, spare } = useRoom(listRef, items, open)

  const showOlder = async () => {
    if (await older.load()) setOpen(true)
  }

  // "Show fewer" makes the list shorter above the button, so go back to where it starts
  useLayoutEffect(() => {
    if (wasOpen.current && !open) listRef.current.closest('section').scrollIntoView({ behavior: 'instant' })
    wasOpen.current = open
  }, [open])

  return (
    <>
      <ul className={`mine-list ${className}`} data-open={open || undefined} ref={listRef}>
        {items.map((item, i) => <li key={item.id} data-over={(!open && i >= rows) || undefined}>{renderItem(item)}</li>)}
      </ul>
      <p className="mine-more" style={{ top: open ? 0 : -spare }}>
        {older && (open || items.length <= rows) && (
          <>
            <button type="button" className="site-underlined" onClick={showOlder}>
              {older.state === 'busy' ? 'Loading…' : 'Show older ones'}
            </button>
            {older.state === 'failed' && <span role="alert">That didn’t work. Check your internet connection and try again.</span>}
          </>
        )}
        {(open || items.length > rows) && (
          <button type="button" className="site-underlined" aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? 'Show fewer' : seeAll}
          </button>
        )}
        {children}
      </p>
    </>
  )
}
