import { useLayoutEffect, useRef, useState } from 'react'
import { MAX_BIO_LENGTH } from '../../data/profileSkills'
import { useTextRoom } from './useTextRoom'

const HINT = 'your work, your style and what you’re looking for'

/**
 * Your introduction, to type into right where it stands. One that is longer than the screen has room for ends in "…"
 * with "Read more" under it. While somebody types, it scrolls in its place instead.
 */
export function AboutYou({ value, onChange }) {
  const [isTyping, setTyping] = useState(false)
  const [isOpen, setOpen] = useState(false) // all of a long text is shown
  const roomRef = useRef(null)
  const textRef = useRef(null)
  const wasOpen = useRef(false)
  const limit = useTextRoom(roomRef, textRef, value, isOpen)
  const isLong = limit !== null
  const isCut = isLong && !isOpen

  // "Show less" makes the page shorter above the button
  useLayoutEffect(() => {
    if (wasOpen.current && !isOpen) roomRef.current.closest('section').scrollIntoView({ behavior: 'instant', block: 'nearest' })
    wasOpen.current = isOpen
  }, [isOpen])

  return (
    <section className="me-about" data-open={(isLong && isOpen) || undefined} aria-labelledby="me-about-title">
      <div className="me-label">
        <h2 id="me-about-title">About you</h2>
        <span>{value.length} of {MAX_BIO_LENGTH}</span>
      </div>
      <div className="me-bio-room" ref={roomRef}>
        {/* The CSS lays the same text under the field, so that the field becomes just as tall */}
        <div
          className="me-bio"
          data-text={value || HINT}
          data-cut={(isCut && !isTyping) || undefined}
          style={isCut ? { '--most': `${limit.height}px`, '--lines': limit.lines } : undefined}
        >
          <textarea
            id="me-bio"
            ref={textRef}
            rows={1}
            aria-labelledby="me-about-title"
            maxLength={MAX_BIO_LENGTH}
            placeholder={HINT}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onFocus={() => setTyping(true)}
            onBlur={(e) => {
              e.target.scrollTop = 0
              setTyping(false)
            }}
          />
          {isCut && !isTyping && <p aria-hidden="true">{value}</p>}
        </div>
        {isLong && (
          <button type="button" className="site-underlined me-more" aria-expanded={isOpen} onClick={() => setOpen(!isOpen)}>
            {isOpen ? 'Show less' : 'Read more'}
          </button>
        )}
      </div>
    </section>
  )
}
