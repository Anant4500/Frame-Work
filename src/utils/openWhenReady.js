/**
 * Opens an address that first has to be asked for in a new tab. The tab itself opens right away,
 * because browsers block tabs that open later.
 * @param getUrl - returns a promise of the address, or of null
 * @returns whether it opened
 */
export async function openWhenReady(getUrl) {
  const tab = window.open('', '_blank')
  const url = await getUrl()
  if (url && tab) {
    tab.opener = null
    tab.location.replace(url)
    return true
  }
  tab?.close()
  return false
}
