import { useEffect, useRef } from 'react'

/**
 * For a page that shows one thing after another at the same address: each new one starts at the top, and is where the
 * keyboard goes on
 * @returns a ref for the page's <main>
 */
export function useStep(step) {
  const mainRef = useRef(null)
  const shown = useRef(step)

  useEffect(() => {
    if (shown.current === step) return
    shown.current = step
    window.scrollTo(0, 0)
    mainRef.current?.focus({ preventScroll: true })
  }, [step])

  return mainRef
}
