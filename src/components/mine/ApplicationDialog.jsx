import { Link } from 'react-router-dom'
import { shortRole } from '../home/cardText'
import { SiteDialog } from '../site/SiteDialog'
import { FilmPoster } from './FilmPoster'
import './applicants.css'

/**
 * One application: for which film and which role, and what was written
 * @param face - the person's round picture, if there is one to show
 * @param facts - one short line under the title: from where and when
 * @param film - { id, title, poster }
 * @param links - more about the person
 * @param children - buttons for what to do with it
 */
export function ApplicationDialog({ title, face, facts, film, by, role, message, links, onClose, children }) {
  return (
    <SiteDialog labelledBy="application-title" onClose={onClose} className="mine-application">
      <div className="site-dialog-box">
        <div className="mine-application-from">
          {face}
          <div>
            <h2 id="application-title" tabIndex={-1} data-focus-first>{title}</h2>
            {facts && <p>{facts}</p>}
          </div>
        </div>
        <div className="mine-application-text">
          <div className="mine-application-for">
            <FilmPoster film={film} eager />
            <dl>
              <dt>Film</dt>
              <dd><Link to={`/project/${film.id}`}>{film.title}</Link>{by && <> <span>by {by}</span></>}</dd>
              <dt>Role</dt>
              <dd>{shortRole(role)}</dd>
            </dl>
          </div>
          {message ? <p className="mine-application-message">{message}</p> : <p className="mine-application-none">No message was written.</p>}
          {links && <p className="mine-application-links">{links}</p>}
        </div>
        {children}
        <button type="button" className="site-dialog-close" aria-label="Close" onClick={onClose}>×</button>
      </div>
    </SiteDialog>
  )
}
