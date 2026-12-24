import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { usePageTitle } from '../hooks/usePageTitle'
import { NewFilm } from '../components/create/NewFilm'
import SiteHeader from '../components/site/SiteHeader'
import SiteFooter from '../components/site/SiteFooter'
import { SiteStill } from '../components/site/SiteStill'
import './CreateProjectPage.css'

function CreateProjectPage() {
  const { user } = useAuth()
  usePageTitle('Create Project | FrameWork')

  return (
    <div className="site film-page">
      <SiteHeader section="/my-projects" />
      <main>
        {!user ? <LoginFirst /> : user.role === 'creator' ? <NewFilm key={user.id} /> : <CreatorsOnly />}
      </main>
      <SiteFooter />
    </div>
  )
}

function LoginFirst() {
  const { pathname, search, hash } = useLocation()
  return (
    <SiteStill picture="phone-booth" title="Log in to create a project" text="You need an account before you can post a film.">
      <Link to="/login" state={{ from: `${pathname}${search}${hash}` }} className="site-button">Login</Link>
      <Link to="/register" className="site-button site-button--line">Register</Link>
    </SiteStill>
  )
}

function CreatorsOnly() {
  return (
    <SiteStill
      picture="station"
      title="You joined as a collaborator"
      text="Collaborators find films and apply for roles. Only creators can post a film."
      note={<BecomeCreator />}
    >
      <Link to="/explore" className="site-button">Explore Projects</Link>
      <Link to="/my-projects" className="site-button site-button--line">Go to Dashboard</Link>
    </SiteStill>
  )
}

/** An account can't change sides, and the Register page is only there for people who are logged out */
function BecomeCreator() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [failed, setFailed] = useState(false)

  const start = async () => {
    setFailed(false)
    if (await logout().catch(() => false)) navigate('/register')
    else setFailed(true)
  }

  return (
    <>
      Want to post your own film? You need a creator account, with another email.{' '}
      <button type="button" className="site-underlined" onClick={start}>Log out and register</button>
      {failed && <span role="alert"> We couldn’t log you out. Check your internet connection and try again.</span>}
    </>
  )
}

export default CreateProjectPage
