import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

/** The team chat is a part of the project's page now. Its old address leads there, for links that people kept. */
function TeamChatPage({ id }) {
  const { user } = useAuth()
  const { pathname, search, hash } = useLocation()
  if (!user) return <Navigate to="/login" replace state={{ from: `${pathname}${search}${hash}` }} />
  return <Navigate to={`/project/${id}?tab=chat`} replace />
}

export default TeamChatPage
