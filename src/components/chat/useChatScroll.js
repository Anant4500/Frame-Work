import { useCallback, useLayoutEffect, useRef, useState } from 'react'

/** This close to the end counts as being there */
const NEAR = 40

const sizeOf = (list) => `${list.scrollHeight} ${list.clientHeight}`

/**
 * Keeps the end of a conversation in view, as long as the reader is there. Somebody reading further up stays where
 * they are, whatever is added above or below.
 * @param listRef - the element that scrolls; the conversation is its only child
 * @param first - the id of the oldest message there is
 * @param last - the id of the newest one
 * @param sending - the id of the reader's own message that is on its way, if any; writing one always brings them to the end
 * @returns whether something came in that they have not seen yet, a function that goes there, and the scroll handler
 */
export function useChatScroll(listRef, { first, last, sending }) {
  const [hasNews, setHasNews] = useState(false)
  const atEnd = useRef(true)
  const fromEnd = useRef(0) // how far the top of the view is from the end of the conversation
  const size = useRef('')
  const shown = useRef({ first, last, sending })

  const toEnd = useCallback(() => {
    const list = listRef.current
    list.scrollTop = list.scrollHeight
    atEnd.current = true
    setHasNews(false)
  }, [listRef])

  const look = useCallback(() => {
    const list = listRef.current
    fromEnd.current = list.scrollHeight - list.scrollTop
    atEnd.current = fromEnd.current - list.clientHeight < NEAR
    if (atEnd.current) setHasNews(false)
  }, [listRef])

  // Where something has just grown, the reader has not moved: the observer below deals with that
  const handleScroll = () => {
    if (sizeOf(listRef.current) === size.current) look()
  }

  useLayoutEffect(() => {
    const list = listRef.current
    const before = shown.current
    shown.current = { first, last, sending }
    if (atEnd.current || (sending && sending !== before.sending)) {
      toEnd()
      return
    }
    if (first !== before.first) list.scrollTop = list.scrollHeight - fromEnd.current
    if (last !== before.last) setHasNews(true)
  }, [listRef, toEnd, first, last, sending])

  // A growing text box, a turned phone or a font that arrives changes the heights without a new message
  useLayoutEffect(() => {
    const list = listRef.current
    const observer = new ResizeObserver(() => {
      size.current = sizeOf(list)
      if (atEnd.current) toEnd()
      else look()
    })
    observer.observe(list)
    observer.observe(list.firstElementChild)
    return () => observer.disconnect()
  }, [listRef, toEnd, look])

  return { hasNews, toEnd, handleScroll }
}
