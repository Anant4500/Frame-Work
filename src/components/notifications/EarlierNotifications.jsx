import { formatTimeAgo, notificationFilm } from '../../utils/notifications'
import { ShortList } from '../mine/ShortList'
import { NotificationLink } from './NotificationLink'
import { NotificationPoster } from './NotificationPoster'

/** The ones that were read before, as a list */
export function EarlierNotifications({ items, older }) {
  return (
    <section className="news-earlier" aria-labelledby="news-earlier-title">
      <h2 id="news-earlier-title">Earlier</h2>
      <ShortList
        className="news-rows"
        items={items}
        seeAll="Show older ones"
        older={older}
        renderItem={(n) => <Row notification={n} />}
      />
    </section>
  )
}

function Row({ notification: n }) {
  const film = notificationFilm(n)
  const when = <time dateTime={n.created_at}>{formatTimeAgo(n.created_at)}</time>
  return (
    <div className="news-row">
      <NotificationPoster film={film} />
      <div className="news-words">
        <h3><NotificationLink notification={n} /></h3>
        <p>{film?.title}<span className="news-when">{film && ', '}{when}</span></p>
      </div>
      {when}
    </div>
  )
}
