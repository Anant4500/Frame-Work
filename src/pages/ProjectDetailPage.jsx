import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { usePageTitle } from '../hooks/usePageTitle'
import { useProject } from '../hooks/useProject'
import SiteHeader from '../components/site/SiteHeader'
import SiteFooter from '../components/site/SiteFooter'
import CreatorProject from '../components/project/creator/CreatorProject'
import { ProjectFrameWaiting } from '../components/project/ProjectFrame'
import { visitorStatus } from '../components/project/projectPage'
import TeamProject from '../components/project/TeamProject'
import VisitorProject from '../components/project/VisitorProject'
import { ProjectHeroWaiting } from '../components/project/ProjectHero'
import './ProjectDetailPage.css'

/** One project. Its creator gets the page to manage it, its team the page to work on it, everyone else the page about the film. */
function ProjectDetailPage({ id }) {
  const { user } = useAuth()
  // Another project, or signing in or out, starts afresh
  return <ProjectContent key={`${id}:${user?.id || 'anonymous'}`} id={id} user={user} />
}

function ProjectContent({ id, user }) {
  const data = useProject(id)
  const { status, project } = data
  const { search, state } = useLocation()

  usePageTitle(
    status === 'missing'
      ? 'Project Not Found | FrameWork'
      : `${project?.title || 'Project Details'} | FrameWork`
  )

  const isOwn = status === 'ready' && Boolean(user) && user.id === project.creator_id
  // "?view=film" shows the team what visitors see, where they can apply for another role
  const onTeam = status === 'ready' && !isOwn && !data.applicationsError
    && visitorStatus(project, user?.id) === 'accepted' && !/[?&]view=film/.test(search)
  // Until it has loaded, a creator could be waiting for a project of their own or for someone else's
  const isUnsure = status === 'loading' && user?.role === 'creator'
  // My Projects and the Dashboard say that somebody works on it, and only those pages have tabs
  const isExpected = status === 'loading' && Boolean(user) && (Boolean(state?.own) || /[?&](tab|edit)=/.test(search))
  const isFrame = isOwn || onTeam || isExpected

  return (
    <div className={isFrame ? 'site manage-page' : 'site project-page'}>
      <SiteHeader section={isFrame ? '/my-projects' : isUnsure ? undefined : '/explore'} />
      {status === 'loading' && (isExpected ? <ProjectFrameWaiting /> : <main><ProjectHeroWaiting /></main>)}
      {isOwn && <CreatorProject data={data} />}
      {onTeam && <TeamProject data={data} user={user} />}
      {status === 'ready' && !isOwn && !onTeam && <VisitorProject data={data} user={user} />}
      {status === 'error' && (
        <ProjectMessage
          title="Unable to Load Project"
          text="We encountered an issue loading this production. Please check your connection and try again."
        >
          <button type="button" className="site-button" onClick={() => data.reload()}>Try Again</button>
        </ProjectMessage>
      )}
      {status === 'missing' && (
        <ProjectMessage title="Project Not Found" text="This project may have been removed or is not available yet.">
          <Link to="/explore" className="site-button">Explore Projects</Link>
        </ProjectMessage>
      )}
      {!isOwn && !onTeam && <SiteFooter />}
    </div>
  )
}

function ProjectMessage({ title, text, children }) {
  return (
    <main className="project-message">
      <div role="alert">
        <h1 className="project-heading">{title}</h1>
        <p>{text}</p>
      </div>
      {children}
    </main>
  )
}

export default ProjectDetailPage
