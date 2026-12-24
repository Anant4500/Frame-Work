import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FilmPoster } from './FilmPoster'
import { ShortList } from './ShortList'
import { TeamChatLink } from './TeamChatLink'

/** Other people's films that the creator works on: one is shown with its whole poster, more become a list */
export function AlsoOn({ films }) {
  const [film] = films
  return (
    <section className="mine-also" aria-labelledby="also-title">
      <h2 id="also-title">You’re also working on</h2>
      {films.length === 1 ? (
        <div className="mine-also-one">
          <Link to={`/project/${film.id}`} className="mine-film-open">
            <FilmPoster film={film} />
            <h3>{film.title}</h3>
          </Link>
          <p className="mine-dim">{film.role}</p>
          <p className="mine-links"><TeamChatLink film={film} className="site-underlined" /></p>
        </div>
      ) : (
        <ShortList
          className="mine-also-list"
          items={films}
          seeAll={`See all ${films.length}`}
          renderItem={(item) => (
            <>
              <FilmPoster film={item} />
              <div>
                <h3><Link to={`/project/${item.id}`}>{item.title}</Link></h3>
                <p className="mine-dim">{item.role}</p>
                <p className="mine-links"><TeamChatLink film={item} className="site-underlined" /></p>
              </div>
            </>
          )}
        />
      )}
    </section>
  )
}

export function AlsoOnFailed({ onRetry }) {
  const [retrying, setRetrying] = useState(false)
  const retry = async () => {
    if (retrying) return
    setRetrying(true)
    await onRetry()
    setRetrying(false)
  }
  return (
    <section className="mine-also" aria-labelledby="also-title">
      <h2 id="also-title">You’re also working on</h2>
      <p className="mine-none">We couldn’t load the films you’ve joined. Check your internet connection and try again.</p>
      <button type="button" className="site-button site-button--line" aria-disabled={retrying} onClick={retry}>
        {retrying ? 'Trying…' : 'Try Again'}
      </button>
    </section>
  )
}
