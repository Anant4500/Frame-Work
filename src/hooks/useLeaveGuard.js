import { useEffect, useRef } from 'react'

/**
 * Asks before changes that are not saved get lost: on links to another page, and when the tab is closed or loaded again
 * @param active - whether there is something to lose
 * @param onLeave - gets the address somebody wants to go to
 */
export function useLeaveGuard(active, onLeave) {
  const onLeaveRef = useRef(onLeave)
  useEffect(() => {
    onLeaveRef.current = onLeave
  })

  useEffect(() => {
    if (!active) return
    const askBrowser = (e) => e.preventDefault()
    // Before the links themselves notice the click
    const askHere = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
      const link = e.target.closest('a[href]')
      if (!link || link.target === '_blank' || link.origin !== window.location.origin) return
      e.preventDefault()
      onLeaveRef.current(`${link.pathname}${link.search}${link.hash}`)
    }
    window.addEventListener('beforeunload', askBrowser)
    document.addEventListener('click', askHere, true)
    return () => {
      window.removeEventListener('beforeunload', askBrowser)
      document.removeEventListener('click', askHere, true)
    }
  }, [active])
}
