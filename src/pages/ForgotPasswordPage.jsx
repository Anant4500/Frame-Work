import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AuthStill } from '../components/auth/AuthStill'
import { checkEmail, forgotAnswer } from '../components/auth/authRules'
import { EmailField } from '../components/auth/Field'
import { Strip } from '../components/auth/Strip'
import { useFieldNotes } from '../components/auth/useFieldNotes'
import { useStep } from '../components/auth/useStep'
import SiteHeader from '../components/site/SiteHeader'
import { useIsHere } from '../hooks/useIsHere'
import { usePageTitle } from '../hooks/usePageTitle'
import { supabase } from '../lib/supabaseClient'
import '../components/auth/auth.css'

function ForgotPasswordPage() {
  usePageTitle('Forgot Password | FrameWork')
  const { state } = useLocation()
  const sentTo = state?.sentTo // once the link is on its way; the browser's back button leads to the form again
  const mainRef = useStep(sentTo)
  const [email, setEmail] = useState(state?.email || '')

  return (
    <div className="site auth-page">
      <SiteHeader section="/login" />
      <main ref={mainRef} tabIndex={-1}>
        {sentTo ? (
          <AuthStill
            picture="darkroom"
            title="Check your email"
            // The same whether or not there is an account, so that nobody can find out who is a member
            text={`If there’s an account for ${sentTo}, a link to make a new password is on its way. Look in your spam folder too.`}
          >
            <Link to="/login" className="site-button">Back to Login</Link>
          </AuthStill>
        ) : (
          <AskForLink email={email} onEmail={setEmail} />
        )}
      </main>
    </div>
  )
}

function AskForLink({ email, onEmail }) {
  const navigate = useNavigate()
  const isHere = useIsHere()
  const [noteOf, refuse] = useFieldNotes({ email })
  const [answer, setAnswer] = useState(null) // to the last try, with the email it was about
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    const notes = checkEmail({ email })
    if (notes) {
      refuse(notes)
      return
    }
    setAnswer((current) => current && { ...current, email: null })
    setBusy(true)
    const address = email.trim()
    const { error } = await supabase.auth.resetPasswordForEmail(address, {
      redirectTo: `${window.location.origin}/reset-password`,
    }).catch((error) => ({ error }))
    if (!isHere.current) return
    if (!error) {
      navigate('/forgot-password', { state: { sentTo: address } })
      return
    }
    console.error('Password reset request error:', error)
    setBusy(false)
    const { notes: wrong, message } = forgotAnswer(error)
    if (wrong) refuse(wrong)
    else setAnswer({ message, email })
  }

  return (
    <AuthStill
      picture="darkroom"
      title="Forgot your password?"
      text="Tell us your email and we’ll send you a link to make a new one."
      strip={answer && <Strip old={answer.email !== email}>{answer.message}</Strip>}
      button={busy ? 'Sending…' : 'Send Reset Link'}
      busy={busy}
      after={<Link to="/login" className="site-underlined">Back to login</Link>}
      onSubmit={submit}
    >
      <EmailField value={email} note={noteOf('email')} readOnly={busy} onChange={onEmail} />
    </AuthStill>
  )
}

export default ForgotPasswordPage
