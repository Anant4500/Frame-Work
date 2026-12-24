const pagePath = (path) => path.toLowerCase().replace(/\/+$/, '') || '/'

/**
 * A link to the page that is already open would do nothing; this takes the visitor back to its top instead.
 * Put it on the header or footer: it handles every link inside.
 */
export function backToTopOnSameLink(event) {
  const link = event.target.closest?.('a[href]')
  if (!link) return
  const target = new URL(link.href, window.location.href)
  if (target.origin === window.location.origin && pagePath(target.pathname) === pagePath(window.location.pathname)) {
    window.scrollTo(0, 0)
  }
}
