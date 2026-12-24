import { useLayoutEffect, useState } from 'react'

/**
 * Whether a text fits in the height that its screen leaves for it.
 * CSS can ask for a fixed number of lines instead with --most-lines, as phones do.
 * @param roomRef - the element that takes what is left of the screen; the text and a button under it stand inside
 * @param fieldRef - the textarea with the text
 * @param isOpen - all of it is shown anyway; then nothing is measured
 * @returns null when all of it fits, otherwise how many whole lines do, and how high those are
 */
export function useTextRoom(roomRef, fieldRef, text, isOpen) {
  const [limit, setLimit] = useState(null)

  useLayoutEffect(() => {
    if (isOpen) return
    const room = roomRef.current
    const field = fieldRef.current
    const measure = () => {
      const style = getComputedStyle(field.parentElement)
      const line = parseFloat(style.lineHeight)
      const fixed = parseInt(style.getPropertyValue('--most-lines'), 10)
      const button = parseFloat(getComputedStyle(room).getPropertyValue('--more'))
      const around = ['paddingTop', 'paddingBottom', 'borderBottomWidth'].reduce((sum, side) => sum + parseFloat(style[side]), 0)
      const full = field.scrollHeight
      const fits = !text || full <= (fixed ? fixed * line : room.clientHeight - around) + 1
      const lines = fits ? 0 : fixed || Math.max(2, Math.floor((room.clientHeight - around - button) / line))
      setLimit((prev) => {
        if (fits) return null
        const height = Math.ceil(lines * line)
        return prev?.lines === lines && prev.height === height ? prev : { lines, height }
      })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(room)
    document.fonts?.addEventListener('loadingdone', measure)
    return () => {
      observer.disconnect()
      document.fonts?.removeEventListener('loadingdone', measure)
    }
  }, [roomRef, fieldRef, text, isOpen])

  return limit
}
