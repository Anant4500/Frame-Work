import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthCard from '../components/AuthCard'
import PasswordInput from '../components/PasswordInput'
import { useAuth } from '../context/useAuth'
import { usePageTitle } from '../hooks/usePageTitle'
import { supabase } from '../lib/supabaseClient'
import { getPasswordResetErrorMessage, validateNewPassword } from '../utils/passwordReset'

const INPUT_CLASS = 'w-full pl-4 py-3.5 bg-[#1A1A1A] border border-white/10 rounded-xl text-sm text-white placeholder:text-white/40 outline-none transition-all duration-300 focus:border-purple/60 disabled:opacity-60'
const BUTTON_CLASS = 'block w-full py-3.5 bg-purple text-white text-center font-semibold rounded-xl transition-all duration-300 hover:bg-purple-dark disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6239BF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#111111]'

/**
 * Reached from the emailed link. Supabase signs the user in so the password can be changed, but the
 * app shows only this form until they finish or cancel. Both end the session.
 */
export default function ResetPasswordPage() {
  usePageTitle('Reset Password | FrameWork')
  const { user, passwordRecovery, logout } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const submittingRef = useRef(false)

  // Ends the session on every device, so an old login can't outlive the old password
  const leave = async (notice) => {
    navigate('/login', { replace: true, state: notice ? { notice } : null })
    await logout()
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submittingRef.current) return
    const problem = validateNewPassword(password, confirmation)
    if (problem) {
      setError(problem)
      return
    }

    submittingRef.current = true
    setLoading(true)
    setError('')
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password })
      if (updateError) throw updateError
      await leave('Your password has been updated. Please log in with your new password.')
    } catch (err) {
      console.error('Password update error:', err)
      setError(getPasswordResetErrorMessage(err))
    } finally {
      submittingRef.current = false
      setLoading(false)
    }
  }

  if (!user || !passwordRecovery) {
    return (
      <AuthCard title="Link Not Valid" subtitle="This reset link has expired or was already used">
        <Link to="/forgot-password" className={BUTTON_CLASS}>Request a New Link</Link>
      </AuthCard>
    )
  }

  return (
    <AuthCard title="Set a New Password" subtitle={`For ${user.email}`} linkLogo={false}>
      <form onSubmit={handleSubmit} className="space-y-5" aria-busy={loading}>
        {error && (
          <div id="reset-error" role="alert" className="px-4 py-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm text-center">
            {error}
          </div>
        )}
        <div>
          <label htmlFor="new-password" className="block text-sm font-medium text-white/60 mb-2">New password</label>
          <PasswordInput
            id="new-password"
            label="new password"
            required
            autoComplete="new-password"
            value={password}
            onChange={(e) => { setPassword(e.target.value); setError('') }}
            disabled={loading}
            aria-describedby={error ? 'reset-error' : undefined}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label htmlFor="confirm-password" className="block text-sm font-medium text-white/60 mb-2">Confirm new password</label>
          <PasswordInput
            id="confirm-password"
            label="confirmed password"
            required
            autoComplete="new-password"
            value={confirmation}
            onChange={(e) => { setConfirmation(e.target.value); setError('') }}
            disabled={loading}
            aria-describedby={error ? 'reset-error' : undefined}
            className={INPUT_CLASS}
          />
        </div>
        <button type="submit" disabled={loading} className={BUTTON_CLASS}>
          {loading ? 'Saving...' : 'Save New Password'}
        </button>
        <button
          type="button"
          onClick={() => leave()}
          disabled={loading}
          className="block mx-auto text-sm text-white/60 hover:text-white transition-colors rounded disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6239BF]"
        >
          Cancel
        </button>
      </form>
    </AuthCard>
  )
}
