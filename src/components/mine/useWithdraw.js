import { useEffect, useRef, useState } from 'react'
import { withdrawApplication } from '../project/withdrawApplication'

/**
 * Taking back one of your own applications: the question first, then the request
 * @param onWithdrawn - gets the application and how it went, { ok, message }
 */
export function useWithdraw(application, onWithdrawn) {
  const [asked, setAsked] = useState(false)
  const [withdrawing, setWithdrawing] = useState(false)
  const buttonRef = useRef(null)
  const keptRef = useRef(false)
  const canWithdraw = application.status === 'pending'
  const asking = asked && canWithdraw

  // "Keep it", or a withdrawal that did not work, gives the keyboard back to the Withdraw button it came from
  useEffect(() => {
    if (!asked && keptRef.current) buttonRef.current?.focus()
    keptRef.current = false
  }, [asked])

  const ask = () => setAsked(true)

  const keep = () => {
    if (withdrawing) return
    keptRef.current = true
    setAsked(false)
  }

  const withdraw = async () => {
    if (withdrawing) return
    setWithdrawing(true)
    const result = await withdrawApplication(application.id)
    await onWithdrawn(application, result)
    keptRef.current = !result.ok
    setWithdrawing(false)
    setAsked(false)
  }

  return { canWithdraw, asking, withdrawing, buttonRef, ask, keep, withdraw }
}

/**
 * What the page does after a withdrawal
 * @param list - all your applications, as useAsyncList returns them
 * @param titleRef - gets the keyboard, because the button that was used is gone
 */
export async function showWithdrawal({ list, say, titleRef }, application, { ok, message }) {
  say(message)
  if (ok) {
    list.setItems((prev) => prev.map((a) => (a.id === application.id ? { ...a, status: 'withdrawn' } : a)))
    titleRef.current.focus({ preventScroll: true })
  } else {
    // The creator may have just accepted or rejected it, so show where it stands now
    await list.reload({ quiet: true })
  }
}
