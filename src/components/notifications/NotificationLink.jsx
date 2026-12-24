import { Link } from 'react-router-dom'
import { describeNotification, getNotificationDestination } from '../../utils/notifications'

/** What happened, in one sentence, as a link to where it happened. The page's styles stretch it over the whole row. */
export function NotificationLink({ notification: n, onOpen }) {
  const to = getNotificationDestination(n)
  const sentence = (
    <>
      {!n.is_read && <span className="sr-only">New: </span>}
      {describeNotification(n)}
    </>
  )
  return to ? <Link to={to} onClick={onOpen} className="news-link">{sentence}</Link> : sentence
}
