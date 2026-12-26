import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { usePageTitle } from '../hooks/usePageTitle'
import { CreatorFilms } from '../components/mine/CreatorFilms'
import { Dashboard } from '../components/mine/Dashboard'
import SiteHeader from '../components/site/SiteHeader'
import SiteFooter from '../components/site/SiteFooter'
import { useNote } from '../components/site/useNote'
import './MyProjectsPage.css'

/** One address for two pages: creators see My Projects, collaborators their Dashboard */
function MyProjectsPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [note, say] = useNote()
  const isCreator = user?.role === 'creator'
  usePageTitle(isCreator || !user ? 'My Projects | FrameWork' : 'Dashboard | FrameWork')

  useEffect(() => {
    if (user) return
    navigate('/login', { replace: true, state: { from: `${location.pathname}${location.search}${location.hash}` } })
  }, [user, navigate, location])

  // Another page can leave a message for this one, such as "Project deleted.". Shown once, not again after a refresh.
  useEffect(() => {
    if (!location.state?.note) return
    say(location.state.note)
    navigate(location.pathname, { replace: true })
  }, [location, navigate, say])

  if (!user) return null

  return (
    <div className={isCreator ? 'site mine-page' : 'site mine-page manage-page'}>
      <SiteHeader />
      <main>
        {isCreator ? <CreatorFilms key={user.id} userId={user.id} say={say} /> : <Dashboard key={user.id} userId={user.id} say={say} />}
      </main>
      <SiteFooter />
      <div className="site-note" role="status">{note && <p>{note}</p>}</div>
    </div>
  )
}

export default MyProjectsPage
