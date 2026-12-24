import { useState } from 'react'
import { openWhenReady } from '../utils/openWhenReady'
import { isScriptLinkFresh } from './useProject'

const FAILED = 'We couldn’t open the script. Please try again.'

/**
 * Reading a project's script: over the page, or in a tab of its own.
 * @param data - what useProject returned
 * @param say - shows a short message when it does not work
 */
export function useScriptReader({ scriptLink, getScriptUrl }, say) {
  const [url, setUrl] = useState(null) // the script that is open over the page
  const [retrying, setRetrying] = useState(false)

  const preview = async () => {
    const link = await getScriptUrl()
    if (link) setUrl(link)
    else say(FAILED)
  }

  // For a link to the script. It opens by itself while it still works; an expired one is renewed first.
  const openInTab = async (e) => {
    if (isScriptLinkFresh(scriptLink)) return
    e.preventDefault()
    if (!(await openWhenReady(() => getScriptUrl()))) say(FAILED)
  }

  const retry = async () => {
    setRetrying(true)
    if (!(await getScriptUrl(true))) say(FAILED)
    setRetrying(false)
  }

  return { url, retrying, preview, openInTab, retry, close: () => setUrl(null) }
}
