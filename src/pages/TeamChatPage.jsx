import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { ChatClosed, TeamChat } from '../components/chat/TeamChat'
import SiteHeader from '../components/site/SiteHeader'
import { parseChatProjectId } from '../utils/chatMessages'
import '../components/mine/shelf.css'
import './TeamChatPage.css'

function TeamChatPage({ id }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const projectId = parseChatProjectId(id)

  useEffect(() => {
    if (user) return
    navigate('/login', { replace: true, state: { from: `${location.pathname}${location.search}${location.hash}` } })
  }, [user, navigate, location])

  if (!user) return null

  return (
    <div className="site chat-page">
      <SiteHeader section="/my-projects" />
      {projectId
        ? <TeamChat key={`${projectId}:${user.id}`} projectId={projectId} user={user} />
        : <ChatClosed user={user} />}
    </div>
  )
}

export default TeamChatPage
