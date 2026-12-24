import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'
import { useNotifications } from '../../hooks/useNotifications'
import { describeNotification, formatTimeAgo, getNotificationDestination } from '../../utils/notifications'
import { backToTopOnSameLink } from './backToTop'
import { BellIcon } from './BellIcon'
import { PhotoOrInitial } from './PhotoOrInitial'
import './site.css'

/** How many of the latest notifications the bell shows */
const BELL_SIZE = 10

/**
 * The header of every page
 * @param section - on a page that belongs under a link, that link: "/explore" on a project, "/my-projects" on your own,
 *   "/profile" on your profile, "/notifications" on your notifications, "/login" where a password is reset
 */
function SiteHeader({ section }) {
  const { user } = useAuth()
  return <HeaderContent key={user?.id || 'anonymous'} section={section} />
}

function HeaderContent({ section }) {
  const [open, setOpen] = useState(null) // which menu is open: 'bell' | 'account' | 'phone'
  const [logoutFailed, setLogoutFailed] = useState(false)
  const headerRef = useRef(null)
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const bell = useNotifications(user?.id, { pageSize: BELL_SIZE })

  const toggle = (menu) => setOpen((current) => (current === menu ? null : menu))
  const close = () => setOpen(null)

  useEffect(() => {
    if (!open) return
    const handlePointerDown = (e) => {
      if (!e.target.closest('[data-menu]')) setOpen(null)
    }
    const handleKeyDown = (e) => {
      if (e.key !== 'Escape') return
      setOpen(null)
      headerRef.current?.querySelector(`[data-menu="${open}"] > button`)?.focus()
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  // Tabbing out of a menu closes it
  const closeOnLeave = (e) => {
    if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) close()
  }

  const handleLogout = async () => {
    setLogoutFailed(false)
    close()
    const signedOut = await logout().catch(() => false)
    if (!signedOut) {
      setLogoutFailed(true)
      return
    }
    navigate('/')
  }

  const projectsLabel = user?.role === 'creator' ? 'My Projects' : 'Dashboard'
  const unreadLabel = bell.unread > 99 ? '99+' : bell.unread

  return (
    <header className="site-header" ref={headerRef} onClick={backToTopOnSameLink}>
      <Link to="/" className="site-logo">FrameWork</Link>

      <nav className="site-nav" aria-label="Main">
        <NavLink to="/explore" className={section === '/explore' ? 'is-section' : undefined}>Explore</NavLink>
        <NavLink to="/marketplace">Marketplace</NavLink>
        {user ? (
          <>
            <NavLink to="/my-projects" className={section === '/my-projects' ? 'is-section' : undefined}>{projectsLabel}</NavLink>
            <div className="site-menu" data-menu="bell" onBlur={closeOnLeave}>
              <button
                type="button"
                className={section === '/notifications' ? 'site-bell is-section' : 'site-bell'}
                onClick={() => toggle('bell')}
                aria-expanded={open === 'bell'}
                aria-label={bell.unread > 0 ? `Notifications, ${unreadLabel} unread` : 'Notifications'}
              >
                <BellIcon dot={bell.unread > 0} />
              </button>
              {open === 'bell' && <BellPanel bell={bell} onNavigate={close} />}
            </div>
            <div className="site-menu" data-menu="account" onBlur={closeOnLeave}>
              <button
                type="button"
                className={section === '/profile' ? 'site-avatar is-section' : 'site-avatar'}
                onClick={() => toggle('account')}
                aria-expanded={open === 'account'}
                aria-label="Your account"
              >
                <PhotoOrInitial src={user.avatar} name={user.name || '?'} />
              </button>
              {open === 'account' && (
                <div className="site-panel site-panel--account">
                  <PanelIdentity user={user} />
                  <Link to="/profile" onClick={close}>Your Profile</Link>
                  <Link to="/my-projects" onClick={close}>{projectsLabel}</Link>
                  <button type="button" className="site-panel-logout" onClick={handleLogout}>Log Out</button>
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            <NavLink to="/login" className={section === '/login' ? 'is-section' : undefined}>Login</NavLink>
            <Link to="/register" className="site-register">Register</Link>
          </>
        )}
      </nav>

      <div className="site-phone" data-menu="phone" onBlur={closeOnLeave}>
        <button type="button" className="site-phone-button" onClick={() => toggle('phone')} aria-expanded={open === 'phone'}>
          Menu
        </button>
        {open === 'phone' && (
          <nav className="site-panel site-panel--phone" aria-label="Main">
            {user && <PanelIdentity user={user} />}
            <NavLink to="/explore" onClick={close}>Explore</NavLink>
            <NavLink to="/marketplace" onClick={close}>Marketplace</NavLink>
            {user ? (
              <>
                <NavLink to="/my-projects" onClick={close}>{projectsLabel}</NavLink>
                <NavLink to="/notifications" onClick={close}>
                  Notifications
                  {bell.unread > 0 && <span className="site-panel-count">{unreadLabel} new</span>}
                </NavLink>
                <NavLink to="/profile" end onClick={close}>Your Profile</NavLink>
                <button type="button" className="site-panel-logout" onClick={handleLogout}>Log Out</button>
              </>
            ) : (
              <>
                <NavLink to="/login" onClick={close}>Login</NavLink>
                <Link to="/register" onClick={close}>Register</Link>
              </>
            )}
          </nav>
        )}
      </div>

      {logoutFailed && (
        <p role="alert" className="site-alert">
          We couldn’t log you out. Check your internet connection and try again.
        </p>
      )}
    </header>
  )
}

function PanelIdentity({ user }) {
  return (
    <div className="site-panel-identity">
      <strong>{user.name}</strong>
      <span>{user.role === 'creator' ? 'Creator' : 'Collaborator'}</span>
    </div>
  )
}

function BellPanel({ bell, onNavigate }) {
  const openNotification = (notification) => {
    bell.markRead(notification)
    onNavigate()
  }

  return (
    <div className="site-panel site-panel--bell">
      <div className="site-bell-head">
        <h2>Notifications</h2>
        {bell.unread > 0 && (
          <button type="button" className="site-underlined" onClick={bell.markAllRead}>Mark all as read</button>
        )}
      </div>
      {bell.markingAll === 'failed' && (
        <p role="alert" className="site-bell-failed">That didn’t work. Check your internet connection and try again.</p>
      )}

      {bell.status === 'loading' && <p role="status" className="site-bell-note">Loading…</p>}

      {bell.status === 'error' && (
        <div className="site-bell-note">
          <strong>We couldn’t load your notifications</strong>
          <button type="button" className="site-underlined" onClick={bell.reload}>Try again</button>
        </div>
      )}

      {bell.status === 'ready' && bell.items.length === 0 && (
        <div className="site-bell-note">
          <strong>You’re all caught up</strong>
          News about your projects and roles will show up here.
        </div>
      )}

      {bell.status === 'ready' && bell.items.length > 0 && (
        <ul className="site-bell-list">
          {bell.items.map((n) => (
            <li key={n.id}>
              <Link
                to={getNotificationDestination(n) || '/notifications'}
                className={n.is_read ? undefined : 'is-unread'}
                onClick={() => openNotification(n)}
              >
                {n.project?.poster_url ? <img src={n.project.poster_url} alt="" /> : <span className="site-bell-noposter" />}
                <span>
                  <strong>
                    {!n.is_read && <span className="sr-only">Unread: </span>}
                    {describeNotification(n)}
                  </strong>
                  <small>{[n.project?.title, formatTimeAgo(n.created_at)].filter(Boolean).join(', ')}</small>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Link to="/notifications" className="site-bell-all" onClick={onNavigate}>
        <span className="site-underlined">See all notifications</span>
      </Link>
    </div>
  )
}

export default SiteHeader
