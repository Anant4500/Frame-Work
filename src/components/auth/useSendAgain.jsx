import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../../context/useAuth'
import { resendAnswer } from './authRules'

const WAIT = 60000 // Supabase sends no more than one email a minute to the same person

/**
 * Sends the email that confirms an account once more
 * @returns answer - { good, message }, or null while there is nothing to say; stripRef - for the strip that says it
 */
export function useSendAgain(email) {
  const { resendConfirmation } = useAuth()
  const [answer, setAnswer] = useState(null)
  const [sending, setSending] = useState(false)
  const stripRef = useRef(null)

  useEffect(() => {
    // The button that was pressed may have made room for the answer
    if (answer && document.activeElement === document.body) stripRef.current?.focus({ preventScroll: true })
    if (!answer?.good) return
    const timer = setTimeout(() => setAnswer(null), WAIT)
    return () => clearTimeout(timer)
  }, [answer])

  const send = async () => {
    if (sending) return
    setSending(true)
    try {
      await resendConfirmation(email)
      setAnswer({ good: true, message: 'Sent again. Please wait a minute before you ask for another one.' })
    } catch (error) {
      console.error('Sending the email again failed:', error)
      setAnswer({ good: false, message: resendAnswer(error) })
    } finally {
      setSending(false)
    }
  }

  const button = (
    <button type="button" className="site-underlined" onClick={send}>{sending ? 'Sending…' : 'Send the email again'}</button>
  )
  return { answer, button, stripRef }
}
