import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { usePageTitle } from '../hooks/usePageTitle'
import { useProject } from '../hooks/useProject'
import SiteHeader from '../components/site/SiteHeader'
import SiteFooter from '../components/site/SiteFooter'
import './ProjectDetailPage.css' // before the creator's page, whose styles build on these
import CreatorProject from '../components/project/creator/CreatorProject'
import VisitorProject from '../components/project/VisitorProject'
import { ProjectHeroWaiting } from '../components/project/ProjectHero'

/** One project. Its creator gets the page to manage it, everyone else the page about the film. */
function ProjectDetailPage({ id }) {
  const { user } = useAuth()
  // Another project, or signing in or out, starts afresh
  return <ProjectContent key={`${id}:${user?.id || 'anonymous'}`} id={id} user={user} />
}

function ProjectContent({ id, user }) {
  const data = useProject(id)
  const { status, project } = data

  usePageTitle(
    status === 'missing'
      ? 'Project Not Found | FrameWork'
      : `${project?.title || 'Project Details'} | FrameWork`
  )

  const isOwn = status === 'ready' && Boolean(user) && user.id === project.creator_id
  // Until it has loaded, a creator could be waiting for a project of their own or for someone else's
  const isUnsure = status === 'loading' && user?.role === 'creator'

  return (
    <div className={isOwn ? 'site project-page manage-page' : 'site project-page'}>
      <SiteHeader section={isOwn ? '/my-projects' : isUnsure ? undefined : '/explore'} />
      {status === 'loading' && <main><ProjectHeroWaiting /></main>}
      {status === 'ready' && (isOwn ? <CreatorProject data={data} /> : <VisitorProject data={data} user={user} />)}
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
      {isOwn ? <SiteFooter to="/my-projects" label="My Projects" /> : <SiteFooter />}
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
