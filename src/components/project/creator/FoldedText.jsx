import { useLayoutEffect, useRef, useState } from 'react'

/** A text that shows as many lines as the CSS gives it with --lines, and "Read More" when there is more */
export function FoldedText({ text }) {
  const [open, setOpen] = useState(false)
  const [isCut, setIsCut] = useState(false)
  const textRef = useRef(null)

  useLayoutEffect(() => {
    if (open) return
    const p = textRef.current
    const measure = () => setIsCut(p.scrollHeight > p.clientHeight + 1)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(p)
    return () => observer.disconnect()
  }, [text, open])

  return (
    <div className="manage-story" data-open={open || undefined}>
      <p ref={textRef}>{text}</p>
      {(open || isCut) && (
        <button type="button" className="site-underlined" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Show Less' : 'Read More'}
        </button>
      )}
    </div>
  )
}
