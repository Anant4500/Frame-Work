import { Link } from 'react-router-dom'
import { PersonWaiting, PublicPerson } from '../components/person/PublicPerson'
import { usePerson } from '../components/person/usePerson'
import SiteHeader from '../components/site/SiteHeader'
import SiteFooter from '../components/site/SiteFooter'
import { SiteStill } from '../components/site/SiteStill'
import { useAuth } from '../context/useAuth'
import { usePageTitle } from '../hooks/usePageTitle'
import './PublicProfilePage.css'

/** Somebody's profile as everyone sees it. Changing your own is on ProfilePage. */
function PublicProfilePage({ id }) {
  return <Profile key={id} id={id} />
}

function Profile({ id }) {
  const { user } = useAuth()
  const data = usePerson(id)
  const { status, person } = data
  const isOwn = status === 'ready' && user?.id === person.id
  const title = status === 'missing' ? 'Profile Not Found' : person?.name || 'Profile'
  usePageTitle(`${title} | FrameWork`)

  return (
    <div className="site person-page">
      <SiteHeader section={isOwn ? '/profile' : undefined} />
      <main>
        {status === 'loading' && <PersonWaiting />}
        {status === 'ready' && <PublicPerson data={data} isOwn={isOwn} />}
        {status === 'error' && (
          <SiteStill
            picture="darkroom"
            alert
            title="We couldn’t load this profile"
            text="Check your internet connection and try again."
          >
            <button type="button" className="site-button" onClick={data.reload}>Try Again</button>
            <Link to="/explore" className="site-button site-button--line">Explore Projects</Link>
          </SiteStill>
        )}
        {status === 'missing' && (
          <SiteStill
            picture="station"
            title="Profile not found"
            text="This person may have left FrameWork, or the link isn’t right."
          >
            <Link to="/explore" className="site-button">Explore Projects</Link>
          </SiteStill>
        )}
      </main>
      <SiteFooter />
    </div>
  )
}

export default PublicProfilePage
