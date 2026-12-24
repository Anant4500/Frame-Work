import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useNotifications } from '../../hooks/useNotifications'
import { splitNotifications } from '../../utils/notifications'
import { SiteStill } from '../site/SiteStill'
import { EarlierNotifications } from './EarlierNotifications'
import { TopNotifications, TopNotificationsWaiting } from './TopNotifications'

const PAGE_SIZE = 50

/** Everything on the Notifications page between the header and the footer */
export function Notifications({ user }) {
  const news = useNotifications(user.id, { pageSize: PAGE_SIZE, unreadFirst: true })
  const { items, total, unread, status, loadOlder, loadingOlder, markRead } = news
  const { top, earlier } = useMemo(() => splitNotifications(items), [items])
  const isCreator = user.role === 'creator'

  if (status === 'loading') return <TopNotificationsWaiting />

  if (status === 'error') {
    return (
      <SiteStill picture="darkroom" alert title="We couldn’t load your notifications" text="Check your internet connection and try again.">
        <button type="button" className="site-button" onClick={news.reload}>Try Again</button>
      </SiteStill>
    )
  }

  if (items.length === 0) {
    return (
      <SiteStill
        picture="phone-booth"
        title="You’re all caught up"
        text="News about your projects and roles will show up here as it happens."
      >
        <Link to="/my-projects" className="site-button">{isCreator ? 'Go to My Projects' : 'Go to Dashboard'}</Link>
      </SiteStill>
    )
  }

  // Under the last list of the page
  const older = items.length < total ? { load: loadOlder, state: loadingOlder } : null
  const alone = earlier.length === 0
  return (
    <>
      <TopNotifications
        items={top}
        alone={alone}
        older={alone ? older : null}
        unread={unread}
        markingAll={news.markingAll}
        markAllRead={news.markAllRead}
        markRead={markRead}
        isCreator={isCreator}
      />
      {!alone && <EarlierNotifications items={earlier} older={older} />}
    </>
  )
}
