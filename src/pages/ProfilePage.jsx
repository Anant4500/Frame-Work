import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { MyProfile } from '../components/me/MyProfile'
import { useAuth } from '../context/useAuth'
import { usePageTitle } from '../hooks/usePageTitle'
import './ProfilePage.css'

/** Your own profile. What others see of it is PublicProfilePage. */
function ProfilePage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  usePageTitle('Profile | FrameWork')

  useEffect(() => {
    if (user) return
    navigate('/login', { replace: true, state: { from: `${location.pathname}${location.search}${location.hash}` } })
  }, [user, navigate, location])

  return user && <MyProfile key={user.id} user={user} />
}

export default ProfilePage
