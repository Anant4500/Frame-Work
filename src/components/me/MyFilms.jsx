import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useAsyncList } from '../../hooks/useAsyncList'
import { PosterGlow } from '../mine/FilmPoster'
import { ShelfFilm } from '../mine/ShelfFilm'
import { fetchProfileFilms } from './profileRequests'

/** More than this makes no difference to how the shelf is laid out */
const MOST_PLACES = 7

const WORDS = {
  creator: {
    empty: 'Every film you start will show up here, with the people it still needs.',
    start: 'Start a Project',
    next: 'Start a new project',
    path: '/create-project',
  },
  collaborator: {
    empty: 'The films you join will show up here, with your role on each one.',
    start: 'Find Projects',
    next: 'Find your next film',
    path: '/explore',
  },
}

/** The films you made or worked on as whole posters, and after them an empty frame for the next one */
export function MyFilms({ user }) {
  const { id, role } = user
  const films = useAsyncList(useCallback(() => fetchProfileFilms({ id, role }), [id, role]))
  const isCreator = role === 'creator'
  const words = WORDS[isCreator ? 'creator' : 'collaborator']

  if (films.status === 'loading') return <FilmsWaiting />

  if (films.status === 'error') {
    return (
      <NoFilms title="We couldn’t load your films" text="Check your internet connection and try again." alert>
        <button type="button" className="site-button" onClick={() => films.reload()}>Try Again</button>
      </NoFilms>
    )
  }

  if (films.items.length === 0) {
    return (
      <NoFilms title="No films yet" text={words.empty}>
        <Link to={words.path} className="site-button">{words.start}</Link>
      </NoFilms>
    )
  }

  const count = films.items.length
  return (
    <section
      className="me-screen mine-films me-films"
      aria-labelledby="me-films-title"
      data-places={Math.min(count + 1, MOST_PLACES)}
    >
      <PosterGlow films={films.items.slice(0, 4)} />
      <div className="mine-films-head">
        <h2 id="me-films-title">Your films</h2>
        {isCreator
          ? <Link to="/my-projects" className="site-underlined">Go to My Projects</Link>
          : <p>{count} {count === 1 ? 'credit' : 'credits'}</p>}
      </div>
      <ul className="mine-shelf">
        {films.items.map((film) => <ShelfFilm key={film.id} film={film} />)}
        <li>
          <Link to={words.path} className="mine-film-open">
            <span className="mine-frame" aria-hidden="true">
              <svg viewBox="0 0 54 54" stroke="currentColor" strokeWidth="2.5"><path d="M27 6V48M6 27H48" /></svg>
            </span>
            <h3>{words.next}</h3>
          </Link>
        </li>
      </ul>
    </section>
  )
}

/** A few words beside three empty frames, when there is nothing to show */
function NoFilms({ title, text, alert, children }) {
  return (
    <section className="me-screen me-nofilms" aria-labelledby="me-films-title">
      <div role={alert ? 'alert' : undefined}>
        <h2 id="me-films-title">{title}</h2>
        <p>{text}</p>
        {children}
      </div>
      <div className="me-frames" aria-hidden="true"><span /><span /><span /></div>
    </section>
  )
}

/** Grey stand-ins in the same places, while the films load */
function FilmsWaiting() {
  return (
    <section className="me-screen mine-films me-films" aria-labelledby="me-films-title" data-places={4}>
      <div className="mine-films-head"><h2 id="me-films-title">Your films</h2></div>
      <ul className="mine-shelf" role="status" aria-label="Loading your films">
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
