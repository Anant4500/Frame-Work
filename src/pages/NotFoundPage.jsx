import { Link } from 'react-router-dom'
import SiteFooter from '../components/site/SiteFooter'
import SiteHeader from '../components/site/SiteHeader'
import { SiteStill } from '../components/site/SiteStill'
import { usePageTitle } from '../hooks/usePageTitle'

/** For every address that leads nowhere */
function NotFoundPage() {
  usePageTitle('Page Not Found | FrameWork')

  return (
    <div className="site">
      <SiteHeader />
      <main>
        <SiteStill large picture="station" title="Page not found" text="It may have moved, or it was never here.">
          <Link to="/" className="site-button site-button--line">Go Home</Link>
          <Link to="/explore" className="site-button">Explore Projects</Link>
        </SiteStill>
      </main>
      <SiteFooter />
    </div>
  )
}

export default NotFoundPage
