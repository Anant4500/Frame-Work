import { useState, useEffect, useRef, useCallback } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { supabase } from '../lib/supabaseClient'
import {
  getNotificationTitle,
  getNotificationDestination,
  formatNotificationTime,
  mergeNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from '../utils/notifications'

function Header() {
  const { user } = useAuth()
  return <HeaderContent key={user?.id || 'anonymous'} />
}

function HeaderContent() {
  const [scrolled, setScrolled] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [notifError, setNotifError] = useState(false)
  const [markingAllRead, setMarkingAllRead] = useState(false)
  const [logoutError, setLogoutError] = useState(null)
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const dropdownRef = useRef(null)
  const notifRef = useRef(null)
  const bellRef = useRef(null)

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    setMobileMenuOpen(false)
    setProfileOpen(false)
    setNotifOpen(false)
  }, [location])

  // Exact unread count query
  const fetchUnreadCount = useCallback(async () => {
    if (!user?.id) return
    try {
      const { count, error } = await supabase
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('is_read', false)
      if (!error) {
        setUnreadCount(count ?? 0)
      }
    } catch (err) {
      console.error('Error fetching unread count:', err)
    }
  }, [user?.id])

  // Fetch latest 10 notifications and exact unread count concurrently
  const fetchNotifications = useCallback(async () => {
    if (!user?.id) return
    try {
      setNotifError(false)
      const [notifsRes, countRes] = await Promise.all([
        supabase
          .from('notifications')
          .select('id, user_id, project_id, application_id, type, title, message, is_read, created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(10),
        supabase
          .from('notifications')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .eq('is_read', false)
      ])

      if (notifsRes.error || countRes.error) {
        setNotifError(true)
        if (notifsRes.error) console.error('Error fetching notifications:', notifsRes.error)
        if (countRes.error) console.error('Error fetching unread count:', countRes.error)
        return
      }

      setNotifications((prev) => mergeNotifications(prev, notifsRes.data || [], 10))
      setUnreadCount(countRes.count ?? 0)
    } catch (err) {
      console.error('Error fetching notifications:', err)
      setNotifError(true)
    }
  }, [user?.id])

  // Realtime subscription for notifications
  useEffect(() => {
    if (!user?.id) {
      setNotifications([])
      setUnreadCount(0)
      return
    }

    fetchNotifications()

    const channel = supabase
      .channel(`user-notifications-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setNotifications((prev) => mergeNotifications(prev, [payload.new], 10))
            fetchUnreadCount()
          } else if (payload.eventType === 'UPDATE') {
            setNotifications((prev) =>
              prev.map((n) => (n.id === payload.new.id ? payload.new : n))
            )
            fetchUnreadCount()
          } else if (payload.eventType === 'DELETE') {
            setNotifications((prev) =>
              prev.filter((n) => n.id !== payload.old.id)
            )
            fetchUnreadCount()
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [user?.id, fetchNotifications, fetchUnreadCount])

  // Escape key closes popover and returns focus to bell
  useEffect(() => {
    if (!notifOpen) return
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setNotifOpen(false)
        bellRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [notifOpen])

  const markAllRead = async () => {
    if (unreadCount === 0 || !user?.id || markingAllRead) return
    setMarkingAllRead(true)
    const res = await markAllNotificationsRead(supabase, user.id)
    if (res.success) {
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
      setUnreadCount(0)
    }
    setMarkingAllRead(false)
  }

  const handleNotificationClick = (n) => {
    setNotifOpen(false)
    if (!n.is_read && user?.id) {
      // Optimistically mark as read in local state
      setNotifications((prev) =>
        prev.map((item) => (item.id === n.id ? { ...item, is_read: true } : item))
      )
      setUnreadCount((prev) => Math.max(0, prev - 1))
      // Non-blocking mutation with technical error logging
      markNotificationRead(supabase, user.id, n.id).then((res) => {
        if (!res.success) {
          fetchUnreadCount()
        }
      })
    }
  }


  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setProfileOpen(false)
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const isHome = location.pathname === '/'
  const isAuth = ['/login', '/register', '/forgot-password', '/reset-password'].includes(location.pathname)

  const handleLogout = async () => {
    setLogoutError(null)
    try {
      if (await logout() === false) {
        setLogoutError('Unable to sign out. Check your connection and try again.')
        return
      }
    } catch {
      setLogoutError('Unable to sign out. Check your connection and try again.')
      return
    }
    setProfileOpen(false)
    navigate('/')
  }

  return (
    <header
      id="header"
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled || !isHome
          ? 'bg-black/80 backdrop-blur-xl border-b border-white/5 py-3'
          : 'bg-transparent py-5'
      }`}
    >
      {logoutError && <p role="alert" className="bg-black px-4 py-2 text-center text-sm text-red-400">{logoutError}</p>}
      <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <img
            src="/images/framework-logo.png"
            alt=""
            aria-hidden="true"
            className="h-7 md:h-8 w-auto object-contain transition-all duration-300 group-hover:drop-shadow-[0_0_12px_rgba(98,57,191,0.6)] group-hover:scale-105"
          />
          <span className="font-['Bebas_Neue',_sans-serif] text-2xl tracking-wider">
            Frame<span className="text-purple">Work</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-6">
          <Link
            to="/explore"
            className={`text-sm font-medium transition-colors duration-300 relative after:content-[''] after:absolute after:bottom-[-4px] after:left-0 after:h-[2px] after:bg-purple after:transition-all after:duration-300 ${
              location.pathname === '/explore'
                ? 'text-white after:w-full'
                : 'text-white/70 hover:text-white after:w-0 hover:after:w-full'
            }`}
          >
            Explore
          </Link>
          <Link
            to="/marketplace"
            className={`text-sm font-medium transition-colors duration-300 relative after:content-[''] after:absolute after:bottom-[-4px] after:left-0 after:h-[2px] after:bg-purple after:transition-all after:duration-300 ${
              location.pathname === '/marketplace'
                ? 'text-white after:w-full'
                : 'text-white/70 hover:text-white after:w-0 hover:after:w-full'
            }`}
          >
            Marketplace
          </Link>
          {user && (
            <Link
              to="/my-projects"
              className={`text-sm font-medium transition-colors duration-300 relative after:content-[''] after:absolute after:bottom-[-4px] after:left-0 after:h-[2px] after:bg-purple after:transition-all after:duration-300 ${
                location.pathname === '/my-projects'
                  ? 'text-white after:w-full'
                  : 'text-white/70 hover:text-white after:w-0 hover:after:w-full'
              }`}
            >
              {user.role === 'creator' ? 'My Projects' : 'Dashboard'}
            </Link>
          )}

          {user ? (
            /* ─── Logged-in state ─── */
            <div className="flex items-center gap-2 ml-2">
              {/* Notification Bell */}
              <div className="relative" ref={notifRef}>
                <button
                  id="notif-bell-btn"
                  ref={bellRef}
                  onClick={() => { setNotifOpen(!notifOpen); setProfileOpen(false) }}
                  className="relative p-2 rounded-full transition-all duration-300 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6239BF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0A0F]"
                  aria-label={unreadCount > 0 ? `Notifications, ${unreadCount > 99 ? '99+' : unreadCount} unread` : 'Notifications'}
                  aria-expanded={notifOpen}
                  aria-controls="header-notifications-popover"
                >
                  <svg className="w-5 h-5 text-white/70" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
                  </svg>
                  {unreadCount > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-black animate-pulse"
                    >
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </button>

                {/* Notification Dropdown */}
                <div
                  id="header-notifications-popover"
                  className={`absolute right-0 top-full mt-2 w-[calc(100vw-2rem)] max-w-80 sm:w-80 bg-[#111111] border border-white/10 rounded-xl shadow-[0_16px_48px_rgba(0,0,0,0.5)] overflow-hidden transition-all duration-300 origin-top-right ${
                    notifOpen
                      ? 'opacity-100 scale-100 translate-y-0'
                      : 'opacity-0 scale-95 -translate-y-2 pointer-events-none'
                  }`}
                >
                  {/* Header */}
                  <div className="px-4 py-3 border-b border-white/5 flex items-center justify-between">
                    <p className="text-sm font-semibold text-white">Notifications</p>
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllRead}
                        disabled={markingAllRead}
                        className="text-[11px] font-medium text-purple-light hover:text-white transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#6239BF] rounded px-1"
                      >
                        {markingAllRead ? 'Marking...' : 'Mark all read'}
                      </button>
                    )}
                  </div>

                  {/* List / Error / Empty states */}
                  <div className="max-h-72 overflow-y-auto">
                    {notifError ? (
                      <div className="px-4 py-6 text-center">
                        <p className="text-xs text-white/50 mb-2">Unable to load notifications.</p>
                        <button
                          onClick={fetchNotifications}
                          className="text-xs font-semibold text-purple-light hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#6239BF] rounded px-2 py-1"
                        >
                          Try again
                        </button>
                      </div>
                    ) : notifications.length === 0 ? (
                      <div className="px-4 py-8 text-center">
                        <svg className="w-8 h-8 text-white/10 mx-auto mb-2" aria-hidden="true" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
                        </svg>
                        <p className="text-xs text-white/50">No notifications yet</p>
                      </div>
                    ) : (
                      <ul role="list" className="divide-y divide-white/[0.04]">
                        {notifications.map((n) => {
                          const title = getNotificationTitle(n)
                          const dest = getNotificationDestination(n)
                          const timeStr = formatNotificationTime(n.created_at)
                          const isAccepted = n.type === 'APPLICATION_ACCEPTED'
                          const isRejected = n.type === 'APPLICATION_REJECTED'

                          const rowContent = (
                            <div className="flex items-start gap-2.5">
                              <div className="mt-1 shrink-0">
                                {!n.is_read ? (
                                  <span
                                    aria-hidden="true"
                                    className={`w-2 h-2 rounded-full block ${
                                      isAccepted ? 'bg-emerald-400' : isRejected ? 'bg-rose-400' : 'bg-purple'
                                    }`}
                                  />
                                ) : (
                                  <span aria-hidden="true" className="w-2 h-2 rounded-full bg-white/20 block" />
                                )}
                              </div>
                              <div className="min-w-0 flex-1 break-words">
                                <p className={`text-xs font-semibold leading-tight mb-0.5 ${!n.is_read ? 'text-white' : 'text-white/70'}`}>
                                  {!n.is_read && <span className="sr-only">Unread: </span>}
                                  {title}
                                </p>
                                <p className={`text-xs leading-relaxed line-clamp-2 ${!n.is_read ? 'text-white/80' : 'text-white/50'}`}>
                                  {n.message}
                                </p>
                                <p className="text-[10px] text-white/50 mt-1 font-medium">
                                  {timeStr}
                                </p>
                              </div>
                            </div>
                          )

                          return (
                            <li key={n.id}>
                              {dest ? (
                                <Link
                                  to={dest}
                                  onClick={() => handleNotificationClick(n)}
                                  className={`w-full text-left block px-4 py-3 transition-colors duration-200 hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6239BF] focus-visible:ring-inset ${
                                    !n.is_read ? 'bg-purple/[0.07]' : ''
                                  }`}
                                >
                                  {rowContent}
                                </Link>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleNotificationClick(n)}
                                  className={`w-full text-left block px-4 py-3 transition-colors duration-200 hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6239BF] focus-visible:ring-inset ${
                                    !n.is_read ? 'bg-purple/[0.07]' : ''
                                  }`}
                                >
                                  {rowContent}
                                </button>
                              )}
                            </li>
                          )
                        })}
                      </ul>
                    )}
                  </div>

                  {/* View All Footer */}
                  <div className="p-2.5 border-t border-white/5 bg-[#0e0e13] text-center">
                    <Link
                      to="/notifications"
                      onClick={() => setNotifOpen(false)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-light hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#6239BF] rounded px-2 py-0.5"
                    >
                      <span>View all notifications</span>
                      <span className="text-[11px]" aria-hidden="true">&rarr;</span>
                    </Link>
                  </div>
                </div>
              </div>

              {/* Profile Avatar */}
              <div className="relative" ref={dropdownRef}>
              <button
                id="profile-avatar-btn"
                onClick={() => setProfileOpen(!profileOpen)}
                className="flex items-center gap-2.5 pl-3 pr-1 py-1 rounded-full transition-all duration-300 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6239BF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0A0F]"
              >
                <span className="text-sm font-medium text-white/80 max-w-[100px] truncate">
                  {user.name}
                </span>
                <div className="w-9 h-9 rounded-full bg-purple/20 border-2 border-purple/40 flex items-center justify-center overflow-hidden transition-all duration-300 hover:border-purple hover:shadow-[0_0_15px_rgba(98,57,191,0.3)]">
                  {user.avatar ? (
                    <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-sm font-bold text-purple">
                      {user.name.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
              </button>

              {/* Dropdown */}
              <div
                className={`absolute right-0 top-full mt-2 w-56 bg-[#111111] border border-white/10 rounded-xl shadow-[0_16px_48px_rgba(0,0,0,0.5)] overflow-hidden transition-all duration-300 origin-top-right ${
                  profileOpen
                    ? 'opacity-100 scale-100 translate-y-0'
                    : 'opacity-0 scale-95 -translate-y-2 pointer-events-none'
                }`}
              >
                {/* User Info */}
                <div className="px-4 py-3 border-b border-white/5">
                  <p className="text-sm font-medium text-white truncate">{user.name}</p>
                  <p className="text-xs text-white/30 truncate">{user.email}</p>
                </div>

                <div className="py-1">
                  <Link
                    to="/profile"
                    onClick={() => { setProfileOpen(false) }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-white/60 hover:text-white hover:bg-white/5 transition-all duration-200"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                    </svg>
                    My Profile
                  </Link>
                  <Link
                    to="/my-projects"
                    onClick={() => { setProfileOpen(false) }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-white/60 hover:text-white hover:bg-white/5 transition-all duration-200"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3.375 19.5h17.25m-17.25 0a1.125 1.125 0 01-1.125-1.125M3.375 19.5h1.5C5.496 19.5 6 18.996 6 18.375m-3.75 0V5.625m0 12.75v-1.5c0-.621.504-1.125 1.125-1.125m18.375 2.625V5.625m0 12.75c0 .621-.504 1.125-1.125 1.125m1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125m0 3.75h-1.5A1.125 1.125 0 0118 18.375" />
                    </svg>
                    {user.role === 'creator' ? 'My Projects' : 'Dashboard'}
                  </Link>
                </div>

                <div className="border-t border-white/5 py-1">
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-400/70 hover:text-red-400 hover:bg-red-500/5 transition-all duration-200"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
                    </svg>
                    Logout
                  </button>
                </div>
              </div>
            </div>
            </div>
          ) : (
            /* ─── Logged-out state ─── */
            <>
              <Link
                to="/login"
                className={`ml-2 px-5 py-2.5 border border-white/15 text-white text-sm font-medium rounded-full transition-all duration-300 hover:border-white/30 hover:bg-white/5 hover:scale-[1.03] active:scale-95 ${
                  isAuth ? 'hidden' : ''
                }`}
              >
                Login
              </Link>
              <Link
                to="/register"
                className={`px-5 py-2.5 bg-purple text-white text-sm font-semibold rounded-full transition-all duration-300 hover:bg-purple-dark hover:shadow-[0_0_30px_rgba(98,57,191,0.4)] hover:scale-[1.03] active:scale-95 ${
                  isAuth ? 'hidden' : ''
                }`}
              >
                Register
              </Link>
            </>
          )}
        </nav>

        {/* Mobile Menu Button */}
        <button
          id="mobile-menu-toggle"
          className="md:hidden flex flex-col gap-1.5 p-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6239BF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0A0F]"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle menu"
        >
          <span className={`w-6 h-0.5 bg-white transition-all duration-300 ${mobileMenuOpen ? 'rotate-45 translate-y-2' : ''}`} />
          <span className={`w-6 h-0.5 bg-white transition-all duration-300 ${mobileMenuOpen ? 'opacity-0' : ''}`} />
          <span className={`w-6 h-0.5 bg-white transition-all duration-300 ${mobileMenuOpen ? '-rotate-45 -translate-y-2' : ''}`} />
        </button>
      </div>

      {/* Mobile Menu */}
      <div
        className={`md:hidden absolute top-full left-0 right-0 bg-black/95 backdrop-blur-xl border-b border-white/5 overflow-hidden transition-all duration-500 ${
          mobileMenuOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
        <div className="px-6 py-6 flex flex-col gap-4">
          <Link
            to="/explore"
            className={`transition-colors py-2 ${
              location.pathname === '/explore' ? 'text-purple-light font-medium' : 'text-white/70 hover:text-white'
            }`}
          >
            Explore
          </Link>
          <Link
            to="/marketplace"
            className={`transition-colors py-2 ${
              location.pathname === '/marketplace' ? 'text-purple-light font-medium' : 'text-white/70 hover:text-white'
            }`}
          >
            Marketplace
          </Link>
          {user && (
            <>
              <Link to="/my-projects" className={`transition-colors py-2 font-medium ${location.pathname === '/my-projects' ? 'text-purple-light' : 'text-white/70 hover:text-white'}`}>
                {user.role === 'creator' ? 'My Projects' : 'Dashboard'}
              </Link>
              <Link
                to="/notifications"
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center justify-between py-2 font-medium transition-colors ${
                  location.pathname === '/notifications' ? 'text-purple-light' : 'text-white/70 hover:text-white'
                }`}
              >
                <span>Notifications</span>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 text-[10px] font-bold bg-purple text-white rounded-full">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </Link>
            </>
          )}
          {user ? (
            <>
              <div className="flex items-center gap-3 py-2 border-t border-white/5 mt-2 pt-4">
                <div className="w-8 h-8 rounded-full bg-purple/20 border border-purple/40 flex items-center justify-center overflow-hidden">
                  {user.avatar ? (
                    <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-xs font-bold text-purple">{user.name.charAt(0).toUpperCase()}</span>
                  )}
                </div>
                <span className="text-sm font-medium">{user.name}</span>
              </div>
              <button
                onClick={handleLogout}
                className="text-left text-red-400/70 hover:text-red-400 transition-colors py-2 text-sm"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="mt-2 px-6 py-3 border border-white/15 text-white text-sm font-medium rounded-full text-center transition-all duration-300"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-6 py-3 bg-purple text-white text-sm font-semibold rounded-full text-center transition-all duration-300"
              >
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}

export default Header
