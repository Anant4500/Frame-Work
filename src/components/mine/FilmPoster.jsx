import { useState } from 'react'
import './shelf.css'

/** A film's poster. Without one, or if it fails to load, the film's name on a green panel. */
export function FilmPoster({ film, eager }) {
  const [failed, setFailed] = useState(null) // the address that could not be loaded
  if (!film.poster || film.poster === failed) {
    return <span className="mine-poster mine-poster--none" aria-hidden="true"><span>{film.title}</span></span>
  }
  return (
    <img
      className="mine-poster"
      src={film.poster}
      alt=""
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setFailed(film.poster)}
    />
  )
}

/** The colours of the posters, blurred together behind the first screen */
export function PosterGlow({ films }) {
  return (
    <div className="mine-glow" aria-hidden="true">
      {films.map((film) => <div key={film.id}>{film.poster && <img src={film.poster} alt="" decoding="async" />}</div>)}
    </div>
  )
}
