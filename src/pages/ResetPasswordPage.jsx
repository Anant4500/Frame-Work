import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthStill } from '../components/auth/AuthStill'
import { checkNewPassword, resetAnswer } from '../components/auth/authRules'
import { PasswordField } from '../components/auth/Field'
import { Strip } from '../components/auth/Strip'
import { useFieldNotes } from '../components/auth/useFieldNotes'
import SiteHeader from '../components/site/SiteHeader'
import { useAuth } from '../context/useAuth'
import { usePageTitle } from '../hooks/usePageTitle'
import { supabase } from '../lib/supabaseClient'
import '../components/auth/auth.css'

/**
 * Reached from the emailed link. Supabase signs the visitor in so that the password can be changed, but the site shows
 * only this form until they finish or cancel. Both end the session.
 */
function ResetPasswordPage() {
  usePageTitle('Reset Password | FrameWork')
  const { user, passwordRecovery } = useAuth()
  const canReset = user && passwordRecovery

  return (
    <div className="site auth-page">
      {/* Without links: no other page opens before this is finished */}
      {canReset ? <header className="site-header"><span className="site-logo">FrameWork</span></header> : <SiteHeader section="/login" />}
      <main>{canReset ? <NewPassword email={user.email} /> : <LinkStopped />}</main>
    </div>
  )
}

function LinkStopped() {
  return (
    <AuthStill
      picture="station"
      title="This link has stopped working"
      text="It has expired, or it was already used once."
      after={<Link to="/login" className="site-underlined">Back to login</Link>}
    >
      <Link to="/forgot-password" className="site-button">Get a New Link</Link>
    </AuthStill>
  )
}

function NewPassword({ email }) {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [values, setValues] = useState({ password: '', again: '' })
  const [noteOf, refuse] = useFieldNotes(values)
  const [answer, setAnswer] = useState(null) // to the last try, with the values it was about
  const [busy, setBusy] = useState(false)

  /** Ends the session on every device, so that an old login can't outlive the old password. The login page then opens. */
  const leave = async (notice) => {
    navigate('/login', { replace: true, state: notice ? { notice } : null })
    await logout()
  }

  const submit = async () => {
    const notes = checkNewPassword(values)
    if (notes) {
      refuse(notes)
      return
    }
    setAnswer((current) => current && { ...current, values: null })
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password: values.password }).catch((error) => ({ error }))
    if (error) {
      console.error('Password update error:', error)
      const { notes: wrong, message } = resetAnswer(error)
      if (wrong) refuse(wrong)
      else setAnswer({ message, values })
    } else {
      await leave('Your password has been changed. Please log in with the new one.')
    }
    setBusy(false)
  }

  const field = (name) => ({
    name,
    value: values[name],
    note: noteOf(name),
    autoComplete: 'new-password',
    readOnly: busy,
    onChange: (text) => setValues({ ...values, [name]: text }),
  })

  return (
    <AuthStill
      picture="station"
      title="Make a new password"
      text={`For ${email}`}
      strip={answer && <Strip old={answer.values !== values}>{answer.message}</Strip>}
      button={busy ? 'Saving…' : 'Save New Password'}
      busy={busy}
      after={<button type="button" className="site-underlined" onClick={() => !busy && leave()}>Cancel</button>}
      onSubmit={submit}
    >
      {/* Tells a password manager whose password this is */}
      <input type="text" autoComplete="username" value={email} readOnly hidden />
      <PasswordField {...field('password')} label="New password" what="new password" placeholder="At least 6 characters" />
      <PasswordField {...field('again')} label="Type it again" what="repeated password" placeholder="The same password" />
    </AuthStill>
  )
}

export default ResetPasswordPage
