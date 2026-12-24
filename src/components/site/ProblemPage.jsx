import { SiteStill } from './SiteStill'
import './site.css'

/**
 * For a problem that keeps every page from opening. The header has no links: they would lead back to the same problem.
 * @param children - what to do about it: buttons
 */
export function ProblemPage({ title, text, children }) {
  return (
    <div className="site">
      <header className="site-header"><span className="site-logo">FrameWork</span></header>
      <main><SiteStill picture="darkroom" alert title={title} text={text}>{children}</SiteStill></main>
    </div>
  )
}
