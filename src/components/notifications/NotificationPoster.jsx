import { FilmPoster } from '../mine/FilmPoster'
import { BellIcon } from '../site/BellIcon'

/** The poster of the film a notification is about, or a bell when there is no film (any more) */
export function NotificationPoster({ film, eager }) {
  if (film) return <FilmPoster film={film} eager={eager} />
  return <span className="mine-poster news-nofilm" aria-hidden="true"><BellIcon /></span>
}
