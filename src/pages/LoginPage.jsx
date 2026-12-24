import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { AuthStill } from '../components/auth/AuthStill'
import { checkLogin, loginAnswer, safeDestination } from '../components/auth/authRules'
import { EmailField, PasswordField } from '../components/auth/Field'
import { Strip } from '../components/auth/Strip'
import { useFieldNotes } from '../components/auth/useFieldNotes'
import { useSendAgain } from '../components/auth/useSendAgain'
import SiteHeader from '../components/site/SiteHeader'
import { useAuth } from '../context/useAuth'
import { usePageTitle } from '../hooks/usePageTitle'
import '../components/auth/auth.css'

/** Other pages can send along where to go afterwards (from), good news (notice), and an email address */
function LoginPage() {
  usePageTitle('Login | FrameWork')
  const { user, login } = useAuth()
  const { state } = useLocation()
  const [{ from, notice, email = '' }] = useState(state || {}) // a click on "Login" in the header would empty the state
  const [values, setValues] = useState({ email, password: '' })
  const [noteOf, refuse] = useFieldNotes(values)
  const [answer, setAnswer] = useState(null) // to the last try, with the values it was about
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    const notes = checkLogin(values)
    if (notes) {
      refuse(notes)
      return
    }
    setAnswer((current) => current && { ...current, values: null })
    setBusy(true)
    try {
      await login(values.email.trim(), values.password)
    } catch (error) {
      console.error('Login error:', error)
      const { notes, ...rest } = loginAnswer(error)
      if (notes) refuse(notes)
      else setAnswer({ ...rest, values, id: Date.now() })
    } finally {
      setBusy(false)
    }
  }

  if (user) return <Navigate to={safeDestination(from)} replace />

  const old = answer?.values !== values
  const field = (name) => ({
    name,
    value: values[name],
    note: noteOf(name),
    readOnly: busy,
    onChange: (text) => setValues({ ...values, [name]: text }),
  })

  return (
    <div className="site auth-page">
      <SiteHeader section="/login" />
      <main>
        <AuthStill
          picture="phone-booth"
          title="Welcome back"
          strip={(
            <>
              {answer?.kind === 'unconfirmed' && <ConfirmFirst key={answer.id} email={values.email.trim()} old={old} />}
              {answer?.message && <Strip old={old}>{answer.message}</Strip>}
              {!answer && notice && <Strip good>{notice}</Strip>}
            </>
          )}
          button={busy ? 'Logging in…' : 'Login'}
          busy={busy}
          after={<>New here? <Link to="/register" className="site-underlined">Register</Link></>}
          onSubmit={submit}
        >
          <EmailField {...field('email')} />
          <PasswordField
            {...field('password')}
            label="Password"
            placeholder="Your password"
            autoComplete="current-password"
            across={<Link to="/forgot-password" state={{ email: values.email }} className="site-underlined">Forgot password?</Link>}
          />
        </AuthStill>
      </main>
    </div>
  )
}

/** The account is there, but the link in the first email was never opened */
function ConfirmFirst({ email, old }) {
  const { answer, button, stripRef } = useSendAgain(email)
  if (answer?.good) return <Strip good old={old} ref={stripRef}>{answer.message}</Strip>
  return <Strip old={old} ref={stripRef}>{answer?.message || 'Please confirm your email before you log in.'} {button}</Strip>
}

export default LoginPage
