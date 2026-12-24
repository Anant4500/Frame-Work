import { Link } from 'react-router-dom'
import { FilmPoster, PosterGlow } from './FilmPoster'
import { filmLines } from './minePage'

/** More than this makes no difference to how the shelf is laid out */
const MOST_PLACES = 7

/**
 * The creator's films as whole posters. After the last one comes an empty frame to start a new project;
 * when that frame is further down the page, there is a button for it beside the title.
 */
export function FilmShelf({ films }) {
  const places = Math.min(films.length + 1, MOST_PLACES)
  return (
    <section className="mine-screen mine-films" aria-labelledby="mine-title" data-places={places}>
      <PosterGlow films={films.slice(0, 4)} />
      <div className="mine-films-head">
        <h1 id="mine-title">My Projects</h1>
        <Link to="/create-project" className="site-button site-button--line mine-start">New Project</Link>
      </div>
      <ul className="mine-shelf">
        {films.map((film, i) => <li key={film.id}><Film film={film} eager={i < 4} /></li>)}
        <li>
          <Link to="/create-project" className="mine-film-open">
            <span className="mine-frame" aria-hidden="true">
              <svg viewBox="0 0 54 54" stroke="currentColor" strokeWidth="2.5"><path d="M27 6V48M6 27H48" /></svg>
            </span>
            <h2>Start a new project</h2>
          </Link>
        </li>
      </ul>
    </section>
  )
}

function Film({ film, eager }) {
  const { status, filled, note, hot } = filmLines(film)
  const path = `/project/${film.id}`
  return (
    <>
      <Link to={path} className="mine-film-open">
        <FilmPoster film={film} eager={eager} />
        <h2>{film.title}</h2>
      </Link>
      <p className="mine-film-status">
        {status === 'In production' ? (
          <><span className="mine-long">In production</span><span className="mine-short">Filming</span></>
        ) : status}
        {/* "Completed" is long and leaves no room for the last word on a phone */}
        {filled && (status === 'Completed' ? <>, {filled.replace(' filled', '')}<span className="mine-long"> filled</span></> : `, ${filled}`)}
      </p>
      <p className="mine-film-note">
        {hot ? <Link to={`${path}?tab=applications`} aria-label={`${note} ${film.title}`}>{note}</Link> : note}
      </p>
      <p className="mine-links">
        <Link to={`${path}?edit=true`} className="site-underlined" aria-label={`Edit ${film.title}`}>Edit</Link>
        <Link to={`${path}/team-chat`} className="site-underlined" aria-label={`Team Chat of ${film.title}`}>Team Chat</Link>
      </p>
    </>
  )
}

/** Grey stand-ins in the same places, while the films load */
export function FilmShelfWaiting() {
  return (
    <section className="mine-screen mine-films" aria-labelledby="mine-title" data-places={4}>
      <div className="mine-films-head"><h1 id="mine-title">My Projects</h1></div>
      <ul className="mine-shelf" role="status" aria-label="Loading your projects">
        {[1, 2, 3, 4].map((i) => (
          <li key={i} aria-hidden="true">
            <span className="mine-poster mine-waiting" />
            <span className="mine-waiting mine-waiting-line" />
          </li>
        ))}
      </ul>
    </section>
  )
}
