import { useLayoutEffect } from 'react'

const sizeOf = (section) => `${section.clientWidth} ${getComputedStyle(section).minHeight}`

/**
 * Runs `fit` before the section is first shown, and again when the window or the font changes.
 * @param sectionRef - a section whose min-height is one screen
 * @param fit - adjusts the section so that it fits that screen; keep it the same function between renders
 * @param content - what the section shows; when it changes, the section is fitted again
 */
export function useScreenFit(sectionRef, fit, content) {
  useLayoutEffect(() => {
    const section = sectionRef.current
    let fittedSize = ''
    const run = () => {
      fittedSize = sizeOf(section)
      fit()
    }
    // Phones send "resize" whenever the address bar slides away; the section itself has not changed then
    const handleResize = () => {
      if (fittedSize !== sizeOf(section)) run()
    }
    run()
    window.addEventListener('resize', handleResize)
    document.fonts?.addEventListener('loadingdone', run)
    return () => {
      window.removeEventListener('resize', handleResize)
      document.fonts?.removeEventListener('loadingdone', run)
    }
  }, [sectionRef, fit, content])
}
