import { useState } from 'react'
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom'
import { AuthStill } from '../components/auth/AuthStill'
import { NEW_PERSON } from '../components/auth/authRules'
import { JoinChoice } from '../components/auth/JoinChoice'
import { JoinForm } from '../components/auth/JoinForm'
import { Strip } from '../components/auth/Strip'
import { useSendAgain } from '../components/auth/useSendAgain'
import { useStep } from '../components/auth/useStep'
import SiteHeader from '../components/site/SiteHeader'
import { useAuth } from '../context/useAuth'
import { usePageTitle } from '../hooks/usePageTitle'
import '../components/auth/auth.css'

const ROLES = ['creator', 'collaborator']

/**
 * First which side somebody is on, then the form, then a look at the email. The browser's back button goes through these
 * too, and what is filled in is still there.
 */
function RegisterPage() {
  usePageTitle('Register | FrameWork')
  const { user } = useAuth()
  const sentTo = useLocation().state?.sentTo
  const [params] = useSearchParams()
  const role = ROLES.find((one) => one === params.get('as'))
  const mainRef = useStep(sentTo ? 'sent' : role)
  const [person, setPerson] = useState(NEW_PERSON)

  if (user) return <Navigate to="/" replace />

  return (
    <div className="site auth-page">
      <SiteHeader />
      <main ref={mainRef} tabIndex={-1}>
        {sentTo
          ? <CheckEmail email={sentTo} />
          : role ? <JoinForm key={role} role={role} person={person} onChange={setPerson} /> : <JoinChoice />}
      </main>
    </div>
  )
}

function CheckEmail({ email }) {
  const { answer, button, stripRef } = useSendAgain(email)
  return (
    <AuthStill
      picture="phone-booth"
      title="Check your email"
      text={`We sent a link to ${email}. Open it to finish creating your account. If it isn’t there, look in your spam folder.`}
      strip={answer && <Strip good={answer.good} ref={stripRef}>{answer.message}</Strip>}
      after={!answer?.good && <>Didn’t get it? {button}</>}
    >
      <Link to="/login" state={{ email }} className="site-button">Go to Login</Link>
    </AuthStill>
  )
}

export default RegisterPage
