import { Link } from 'react-router-dom'
import { backToTopOnSameLink } from './backToTop'
import './site.css'

/**
 * The footer of every page
 * @param to - where its link goes, called `label`
 */
function SiteFooter({ to = '/explore', label = 'Explore Projects' }) {
  return (
    <footer className="site-footer" onClick={backToTopOnSameLink}>
      <Link to="/" className="site-footer-logo">FrameWork</Link>
      <Link to={to}>{label}</Link>
      <p>© 2026 FrameWork. Built for filmmakers, by filmmakers.</p>
    </footer>
  )
}

export default SiteFooter
