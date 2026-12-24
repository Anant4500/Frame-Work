import { useLayoutEffect, useRef } from 'react'

/**
 * A window over the page, for the redesigned pages. Built on the browser's own <dialog>, which keeps the
 * keyboard inside, closes on Escape and gives the focus back afterwards. Show it by rendering it.
 * Put data-focus-first on the control that should have the focus when it opens.
 * @param role - "alertdialog" for a question that needs an answer
 * @param locked - while something is being sent, Escape and clicking outside do nothing
 */
export function SiteDialog({ className = '', role, labelledBy, describedBy, onClose, locked = false, children }) {
  const ref = useRef(null)

  useLayoutEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    dialog.querySelector('[data-focus-first]')?.focus()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={ref}
      className={`site-dialog ${className}`}
      role={role}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      // Before the browser acts on it: a second Escape would close the window whatever onCancel says
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || e.defaultPrevented) return
        e.preventDefault()
        if (!locked) onClose()
      }}
      // Other ways to leave, such as "back" on a phone. A file chooser inside that is cancelled also ends up here.
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return
        e.preventDefault()
        if (!locked) onClose()
      }}
      // The browser may still close it by itself; the page has to know
      onClose={() => {
        if (ref.current && !ref.current.open) onClose()
      }}
      // Press, not click: selecting text and letting go outside the box must not close it
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !locked) onClose()
      }}
    >
      {children}
    </dialog>
  )
}
