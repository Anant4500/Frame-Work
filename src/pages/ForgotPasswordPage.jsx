import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import AuthCard from '../components/AuthCard'
import { usePageTitle } from '../hooks/usePageTitle'
import { supabase } from '../lib/supabaseClient'
import { getPasswordResetErrorMessage } from '../utils/passwordReset'

export default function ForgotPasswordPage() {
  usePageTitle('Forgot Password | FrameWork')
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const submittingRef = useRef(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submittingRef.current) return
    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      setError('Please enter your email address.')
      return
    }

    submittingRef.current = true
    setLoading(true)
    setError('')
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
        redirectTo: `${window.location.origin}/reset-password`,
      })
      if (resetError) throw resetError
      setSent(true)
    } catch (err) {
      console.error('Password reset request error:', err)
      setError(getPasswordResetErrorMessage(err))
    } finally {
      submittingRef.current = false
      setLoading(false)
    }
  }

  return (
    <AuthCard title="Forgot Password" subtitle="We'll email you a link to set a new one">
      {sent ? (
        // Worded the same whether or not the account exists, so it can't be used to look up members
        <p role="status" className="text-center text-sm text-white/70 leading-relaxed">
          If an account exists for that email, a reset link is on its way. Check your inbox and spam folder.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5" aria-busy={loading}>
          {error && (
            <div id="forgot-error" role="alert" className="px-4 py-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm text-center">
              {error}
            </div>
          )}
          <div>
            <label htmlFor="forgot-email" className="block text-sm font-medium text-white/60 mb-2">Email</label>
            <input
              id="forgot-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setError('') }}
              disabled={loading}
              placeholder="you@example.com"
              aria-describedby={error ? 'forgot-error' : undefined}
              className="w-full px-4 py-3.5 bg-[#1A1A1A] border border-white/10 rounded-xl text-sm text-white placeholder:text-white/40 outline-none transition-all duration-300 focus:border-purple/60 disabled:opacity-60"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-purple text-white font-semibold rounded-xl transition-all duration-300 hover:bg-purple-dark disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6239BF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#111111]"
          >
            {loading ? 'Sending...' : 'Send Reset Link'}
          </button>
        </form>
      )}
      <p className="text-center text-sm mt-8">
        <Link to="/login" className="text-purple hover:text-purple-light transition-colors font-medium">Back to login</Link>
      </p>
    </AuthCard>
  )
}
