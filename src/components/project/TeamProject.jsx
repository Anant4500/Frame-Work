import { useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useScriptReader } from '../../hooks/useScriptReader'
import { TeamRoom } from '../chat/TeamRoom'
import { upperFirst } from '../home/cardText'
import SiteFooter from '../site/SiteFooter'
import { useNote } from '../site/useNote'
import { FoldedText } from './FoldedText'
import { ManageBlank } from './ManageBlank'
import { isRecruiting, openRoles, ownRoles, storyParagraphs, teamDetails } from './projectPage'
import { ProjectFrame } from './ProjectFrame'

const TABS = [
  { id: 'overview', name: 'Overview' },
  { id: 'script', name: 'Script' },
  { id: 'chat', name: 'Team Chat' },
]

/**
 * A project as somebody on its team sees it. The address holds the chosen page ("?tab=chat").
 * @param data - what useProject returned, once the project is ready
 */
export default function TeamProject({ data, user }) {
  const { project } = data
  const [searchParams, setSearchParams] = useSearchParams()
  const [note, say] = useNote()
  const asked = searchParams.get('tab')
  const tab = TABS.some(({ id }) => id === asked) ? asked : 'overview'

  const show = (id) => {
    setSearchParams({ tab: id }, { replace: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  return (
    <>
      <ProjectFrame
        label="This project"
        tabs={TABS}
        tab={tab}
        onChoose={show}
        top={
          <>
            <h1 className="manage-title" title={project.title}>{project.title}</h1>
            <p className="manage-member">
              <span className="manage-long" data-status={project.status}>{project.status}</span>
              <strong>{ownRoles(project, user.id)}</strong>
            </p>
          </>
        }
      >
        {tab === 'overview' && <Overview project={project} />}
        {tab === 'script' && <Script data={data} say={say} />}
        {tab === 'chat' && <TeamRoom projectId={project.id} userId={user.id} />}
      </ProjectFrame>
      {tab === 'overview' && <SiteFooter to="/my-projects" label={user.role === 'creator' ? 'My Projects' : 'Dashboard'} />}
      <div className="site-note" role="status">{note && <p>{note}</p>}</div>
    </>
  )
}

function Overview({ project }) {
  const { creator } = project
  const story = storyParagraphs(project.description).join('\n\n')
  const open = isRecruiting(project) ? openRoles(project) : 0
  return (
    <div className="manage-two">
      <section aria-labelledby="about-title">
        <h2 id="about-title">About</h2>
        {project.logline && <p className="manage-logline">{project.logline}</p>}
        {story ? <FoldedText text={story} /> : <p className="manage-story">The creator hasn’t written about it yet.</p>}
      </section>
      <section className="manage-facts" aria-labelledby="facts-title">
        <h2 id="facts-title">Project Details</h2>
        <dl>
          {creator && (
            <div>
              <dt>Creator</dt>
              <dd><Link to={`/profile/${creator.id}`} className="site-underlined">{upperFirst(creator.name)}</Link></dd>
            </div>
          )}
          {teamDetails(project).map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
        {open > 0 && (
          <p className="manage-openroles">
            {open === 1 ? '1 role is' : `${open} roles are`} still open.{' '}
            <Link to={`/project/${project.id}?view=film`} className="site-underlined">See open roles</Link>
          </p>
        )}
      </section>
    </div>
  )
}

/** Phones and tablets show only the first page of a PDF inside a page, or nothing at all */
const showsPdf = () => navigator.pdfViewerEnabled !== false && !window.matchMedia('(pointer: coarse)').matches

function Script({ data, say }) {
  const { project, scriptLink, getScriptUrl } = data
  const reader = useScriptReader(data, say)
  const url = scriptLink?.url

  // The link only works for a while, and the page may have been open for longer
  useEffect(() => {
    getScriptUrl()
    // Not again while somebody is reading: a new link would take them back to the first page
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!project.script_url) {
    return <ManageBlank title="No script yet." text="Once the creator uploads it, you can read it here." />
  }
  if (!url) {
    return (
      <ManageBlank title="We couldn’t open the script." text="Check your internet connection and try again.">
        <button type="button" className="site-button site-button--line" aria-disabled={reader.retrying} onClick={() => !reader.retrying && reader.retry()}>
          {reader.retrying ? 'Trying…' : 'Try Again'}
        </button>
      </ManageBlank>
    )
  }
  if (!showsPdf()) {
    return (
      <ManageBlank title="Script" text="It opens in a tab of its own, where you can zoom and turn the pages.">
        <a className="site-button" href={url} target="_blank" rel="noopener noreferrer" onClick={reader.openInTab}>Open Script</a>
      </ManageBlank>
    )
  }
  return (
    <div className="manage-reader">
      <div>
        <h2>Script</h2>
        <a className="site-underlined" href={url} target="_blank" rel="noopener noreferrer" onClick={reader.openInTab}>Open Full Screen</a>
      </div>
      <iframe src={url} title={`Script of ${project.title}`} />
    </div>
  )
}
