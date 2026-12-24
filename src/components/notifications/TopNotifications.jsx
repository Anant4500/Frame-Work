import { useRef } from 'react'
import { describeNotification, formatTimeAgo, notificationAction, notificationFilm } from '../../utils/notifications'
import { ShortList } from '../mine/ShortList'
import { NotificationLink } from './NotificationLink'
import { NotificationPoster } from './NotificationPoster'

/**
 * The first screen: wide strips in the colours of the films they are about
 * @param items - the ones that were new when the page opened, or the latest few when nothing was
 * @param alone - nothing follows under this screen
 * @param unread - how many are still new
 */
export function TopNotifications({ items, alone, older, unread, markingAll, markAllRead, markRead, isCreator }) {
  const titleRef = useRef(null)

  // The button that was used disappears, so the title takes the keyboard
  const handleMarkAll = async (e) => {
    const button = e.currentTarget
    if (!(await markAllRead())) return
    if ([button, document.body].includes(document.activeElement)) titleRef.current?.focus({ preventScroll: true })
  }

  return (
    <section className="news-top" aria-labelledby="news-title" data-count={Math.min(items.length, 3)} data-alone={alone || undefined}>
      <div className="news-head">
        <h1 id="news-title" tabIndex={-1} ref={titleRef}>
          {unread === 0 ? 'You’re all caught up' : (
            <>{unread} new<span className="news-long"> {unread === 1 ? 'notification' : 'notifications'}</span></>
          )}
        </h1>
        {unread > 0 && (
          <div className="news-mark">
            {markingAll === 'failed' && <p role="alert">That didn’t work. Check your internet connection and try again.</p>}
            <button type="button" className="site-underlined" onClick={handleMarkAll}>
              {markingAll === 'busy' ? 'Marking…' : 'Mark all as read'}
            </button>
          </div>
        )}
      </div>
      <ShortList
        className="news-strips"
        items={items}
        seeAll={older ? 'Show more' : `Show all ${items.length}`}
        older={older}
        renderItem={(n) => <Strip notification={n} action={notificationAction(n, isCreator)} onRead={() => markRead(n)} />}
      />
    </section>
  )
}

/** Long sentences are written smaller, so that they fit in their strip */
function lengthOf(sentence) {
  if (sentence.length > 160) return 'very-long'
  return sentence.length > 90 ? 'long' : undefined
}

function Strip({ notification: n, action, onRead }) {
  const film = notificationFilm(n)
  const turnedDown = n.type === 'APPLICATION_REJECTED'
  return (
    <div className="news-strip" data-quiet={turnedDown || undefined} data-length={lengthOf(describeNotification(n))}>
      {film?.poster && !turnedDown && (
        <div className="news-wash" aria-hidden="true"><img src={film.poster} alt="" decoding="async" /></div>
      )}
      <NotificationPoster film={film} eager />
      <div className="news-body">
        <div className="news-words">
          <h2><NotificationLink notification={n} onOpen={onRead} /></h2>
          <p>
            {!n.is_read && <span className="news-dot" />}
            {film && `${film.title}, `}<time dateTime={n.created_at}>{formatTimeAgo(n.created_at)}</time>
          </p>
        </div>
        {/* The link above covers the whole strip; this only shows where it goes */}
        {action && <span className="site-button site-button--line" aria-hidden="true">{action}</span>}
        {!action && !n.is_read && (
          <button type="button" className="site-button site-button--line" onClick={onRead}>Mark as Read</button>
        )}
      </div>
    </div>
  )
}

/** Grey stand-ins in the same places, while they load */
export function TopNotificationsWaiting() {
  return (
    <section className="news-top" role="status" aria-label="Loading your notifications" data-count={3}>
      <div className="news-head" aria-hidden="true"><span className="news-waiting-title mine-waiting" /></div>
      <ul className="mine-list news-strips" aria-hidden="true">
        {[1, 2, 3].map((i) => (
          <li key={i}>
            <div className="news-strip" data-quiet>
              <span className="mine-poster mine-waiting" />
              <div className="news-body"><span className="news-waiting-line mine-waiting" /></div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
