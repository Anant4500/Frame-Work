import { Link } from 'react-router-dom'
import { FilmPoster } from './FilmPoster'

/** A word this long would not fit under a poster in the usual size */
const hasLongWord = (title) => title.split(/[\s-]+/).some((word) => word.length > 13)

/**
 * A film on a profile's shelf: its poster and name, and two lines under them
 * @param film - from toOwnFilm, toCredit or toPublicFilm
 */
export function ShelfFilm({ film, eager }) {
  return (
    <li>
      <Link to={`/project/${film.id}`} className="mine-film-open">
        <FilmPoster film={film} eager={eager} />
        <h3 data-long={hasLongWord(film.title) || undefined}>{film.title}</h3>
      </Link>
      {film.note && <p className="mine-film-status" data-hot={film.hot}>{film.note}</p>}
      <p className="mine-film-note">{film.facts}</p>
    </li>
  )
}
