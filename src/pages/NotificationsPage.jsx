import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { usePageTitle } from '../hooks/usePageTitle'
import { Notifications } from '../components/notifications/Notifications'
import SiteHeader from '../components/site/SiteHeader'
import SiteFooter from '../components/site/SiteFooter'
import './NotificationsPage.css'

function NotificationsPage() {
  usePageTitle('Notifications | FrameWork')
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    if (user) return
    navigate('/login', { replace: true, state: { from: `${location.pathname}${location.search}${location.hash}` } })
  }, [user, navigate, location])

  if (!user) return null

  return (
    <div className="site news-page">
      <SiteHeader section="/notifications" />
      <main><Notifications key={user.id} user={user} /></main>
      <SiteFooter />
    </div>
  )
}

export default NotificationsPage
