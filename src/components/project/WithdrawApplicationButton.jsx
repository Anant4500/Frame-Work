import { useRef, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'

/**
 * Withdraws the signed-in user's pending application after an inline confirmation.
 * Calls onFinished({ ok, message }) with the result, so the page can update and show it.
 */
export default function WithdrawApplicationButton({ applicationId, roleName, onFinished }) {
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)

  const handleWithdraw = async () => {
    if (busyRef.current) return
    busyRef.current = true
    setBusy(true)
    let result
    try {
      const { data, error } = await supabase.rpc('withdraw_project_application', {
        p_application_id: applicationId,
      })
      if (error) throw error
      result = data?.success
        ? { ok: true, message: 'Application withdrawn' }
        : { ok: false, message: data?.error || 'Unable to withdraw this application.' }
    } catch (err) {
      console.error('Error withdrawing application:', err)
      result = { ok: false, message: 'Unable to withdraw right now. Please try again.' }
    }
    busyRef.current = false
    setBusy(false)
    setConfirming(false)
    onFinished(result)
  }

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        aria-label={`Withdraw application${roleName ? ` for ${roleName}` : ''}`}
        className="px-3 py-1.5 text-xs font-semibold text-white/60 hover:text-red-400 border border-white/10 hover:border-red-500/30 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6239BF]"
      >
        Withdraw
      </button>
    )
  }

  return (
    <div role="group" aria-label="Confirm withdrawal" className="flex flex-col gap-2 w-full sm:w-auto sm:max-w-[240px]">
      <p className="text-[11px] text-white/70 leading-snug">
        Withdraw this application? You won&apos;t be able to apply for this role again.
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          autoFocus
          onClick={() => setConfirming(false)}
          disabled={busy}
          className="px-3 py-1.5 text-xs font-semibold text-white/70 hover:text-white bg-white/[0.05] border border-white/10 rounded-full transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6239BF]"
        >
          Keep it
        </button>
        <button
          type="button"
          onClick={handleWithdraw}
          disabled={busy}
          className="px-3 py-1.5 text-xs font-semibold text-red-400 bg-red-500/10 hover:bg-red-500/20 border border-red-500/25 rounded-full transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
        >
          {busy ? 'Withdrawing...' : 'Yes, withdraw'}
        </button>
      </div>
    </div>
  )
}
