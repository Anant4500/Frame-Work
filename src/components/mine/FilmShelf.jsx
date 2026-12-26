import { Link } from 'react-router-dom'
import { FilmPoster } from './FilmPoster'

/** With fewer films than this, their posters are a little larger, and phones show the empty frame too */
const FEW = 3

/** From this number on, "New Project" also stands beside the title */
const MANY = 4

/**
 * The creator's films as posters. Edit and Team Chat come up on a film when the mouse is on it.
 * After the last film comes an empty frame to start a new project.
 */
export function FilmShelf({ films }) {
  const size = films.length < FEW ? 'few' : films.length < MANY ? 'some' : 'many'
  return (
    <section className="desk-films" aria-labelledby="mine-title" data-size={size}>
      <div className="desk-head">
        <h1 id="mine-title">My Projects</h1>
        <Link to="/create-project" className="site-underlined desk-start">New Project</Link>
      </div>
      <ul className="desk-shelf">
        {films.map((film, i) => <Film key={film.id} film={film} eager={i < MANY} />)}
        <li className="desk-new">
          <h2><Link to="/create-project">Start a new project</Link></h2>
          <span className="desk-frame" aria-hidden="true">
            <svg viewBox="0 0 40 40" stroke="currentColor" strokeWidth="2"><path d="M20 4V36M4 20H36" /></svg>
          </span>
        </li>
      </ul>
    </section>
  )
}

/** The name comes first for the keyboard and screen readers; on the screen it stands under the poster */
function Film({ film, eager }) {
  const path = `/project/${film.id}`
  return (
    <li>
      <h2><Link to={path} state={{ own: true }}>{film.title}</Link></h2>
      <div className="desk-poster">
        <FilmPoster film={film} eager={eager} />
        <p className="desk-strip">
          <Link to={`${path}?edit=true`} aria-label={`Edit ${film.title}`}>Edit</Link>
          <Link to={`${path}?tab=chat`} aria-label={`Team Chat of ${film.title}`}>
            <span className="desk-long">Team </span>Chat
          </Link>
        </p>
      </div>
    </li>
  )
}

/** Grey stand-ins in the same places, while the films load */
export function FilmShelfWaiting() {
  return (
    <div className="desk" role="status" aria-label="Loading your projects">
      <section className="desk-films" data-size="some">
        <div className="desk-head"><h1>My Projects</h1></div>
        <ul className="desk-shelf" aria-hidden="true">
          {[1, 2, 3].map((i) => (
            <li key={i}><span className="mine-poster mine-waiting" /><span className="mine-waiting mine-waiting-line" /></li>
          ))}
        </ul>
      </section>
      <section className="desk-people" aria-hidden="true">
        <div className="desk-people-head"><span className="mine-waiting" /></div>
        <ul className="desk-list">
          {[1, 2, 3, 4].map((i) => <li key={i}><span className="desk-face mine-waiting" /><span className="mine-waiting mine-waiting-line" /></li>)}
        </ul>
      </section>
    </div>
  )
}
