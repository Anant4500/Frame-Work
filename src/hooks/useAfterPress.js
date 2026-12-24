import { useCallback, useEffect, useRef } from 'react'

/**
 * Something that closes or moves when a field is left must not do so while the mouse button is still down:
 * the button that is being pressed would slip away from under the pointer and miss its click.
 * @returns a function that runs what it is given once the press that is going on, if any, has done its work
 */
export function useAfterPress() {
  const press = useRef({ isDown: false, waiting: [] })

  useEffect(() => {
    const { current } = press
    const down = () => {
      current.isDown = true
    }
    const up = () => {
      current.isDown = false
      const waiting = current.waiting.splice(0)
      if (waiting.length > 0) setTimeout(() => waiting.forEach((run) => run())) // the click comes right after "up"
    }
    document.addEventListener('pointerdown', down, true)
    document.addEventListener('pointerup', up, true)
    document.addEventListener('pointercancel', up, true)
    return () => {
      document.removeEventListener('pointerdown', down, true)
      document.removeEventListener('pointerup', up, true)
      document.removeEventListener('pointercancel', up, true)
    }
  }, [])

  return useCallback((run) => {
    if (press.current.isDown) press.current.waiting.push(run)
    else setTimeout(run)
  }, [])
}
