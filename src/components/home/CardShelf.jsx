import { useState } from 'react'
import { Link } from 'react-router-dom'

/** How many cards fit on one screen */
export const SHELF_SIZE = 3

/**
 * The three large cards of a Home section. Loading, failure and "nothing yet" take the same space
 * as the cards, so the page never jumps.
 */
export function CardShelf({ list, label, failure, empty, renderCard }) {
  if (list.status === 'loading') {
    return (
      <div className="home-cards" role="status" aria-label={`Loading ${label}`}>
        {Array.from({ length: SHELF_SIZE }, (_, i) => (
          <div key={i} className="home-card home-card--loading" aria-hidden="true">
            <span className="home-card-picture" />
            <strong>&nbsp;</strong>
            <span>&nbsp;</span>
          </div>
        ))}
      </div>
    )
  }

  if (list.status === 'error') {
    return (
      <div className="home-note" role="alert">
        <h3>{failure}</h3>
        <p>Check your internet connection and try again.</p>
        <button type="button" className="site-button" onClick={list.reload}>Try Again</button>
      </div>
    )
  }

  if (list.items.length === 0) {
    return (
      <div className="home-note">
        <h3>{empty.title}</h3>
        <p>{empty.text}</p>
        <Link to={empty.to} className="site-button">{empty.action}</Link>
      </div>
    )
  }

  return (
    <ul className="home-cards" style={{ '--count': list.items.length }}>
      {list.items.map((item) => (
        <li key={item.id}>{renderCard(item)}</li>
      ))}
    </ul>
  )
}

/** A card's picture. Without one, or if it fails to load, shows `placeholder` on a dark panel. */
export function CardPicture({ src, placeholder }) {
  const [failed, setFailed] = useState(false)
  if (!src || failed) {
    return <span className="home-card-picture home-card-picture--empty" aria-hidden="true">{placeholder}</span>
  }
  return (
    <img className="home-card-picture" src={src} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />
  )
}
