import { useAuth } from '../../context/useAuth'
import { usePageTitle } from '../../hooks/usePageTitle'
import { ProblemPage } from '../site/ProblemPage'

const WORDS = {
  'profile-error': {
    title: 'We couldn’t load your account',
    text: 'Check your internet connection and try again.',
  },
  'profile-missing': {
    title: 'We couldn’t find your profile',
    text: 'Try again, or log out. If this keeps happening, please contact the FrameWork team.',
  },
}

/** Somebody is logged in, but their profile did not arrive */
export function AccountProblem({ status }) {
  usePageTitle('Account Error | FrameWork')
  const { retryProfile, logout } = useAuth()
  return (
    <ProblemPage {...WORDS[status]}>
      <button type="button" className="site-button" onClick={retryProfile}>Try Again</button>
      <button type="button" className="site-button site-button--line" onClick={logout}>Log Out</button>
    </ProblemPage>
  )
}
