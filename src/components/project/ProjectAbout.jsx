import { Link } from 'react-router-dom'
import { upperFirst } from '../home/cardText'
import { FilmPoster } from '../mine/FilmPoster'
import { PhotoOrInitial } from '../site/PhotoOrInitial'
import { FoldedText } from './FoldedText'
import { filmDetails, isRecruiting, storyParagraphs } from './projectPage'

/**
 * The film: its poster and who makes it, then its name, what it is doing and what it is about
 * @param children - what stands under the name
 */
export function ProjectAbout({ project, children }) {
  const { creator, logline } = project
  const creatorId = creator?.id || project.creator_id
  const story = storyParagraphs(project.description).join('\n\n')
  return (
    <>
      <div className="project-picture">
        <FilmPoster film={{ title: project.title, poster: project.poster_url }} eager />
        {creator && creatorId && (
          <Link to={`/profile/${creatorId}`} className="project-by">
            <span className="desk-face" aria-hidden="true"><PhotoOrInitial src={creator.avatar} name={creator.name} /></span>
            <span>by <span className="site-underlined">{upperFirst(creator.name)}</span></span>
          </Link>
        )}
      </div>
      <div className="project-words">
        <div className="project-head">
          <h1 data-long={project.title.length > 40 || undefined}>{project.title}</h1>
          <p className="project-status" data-status={project.status}>{isRecruiting(project) ? 'Actively Recruiting' : project.status}</p>
          {children}
        </div>
        <section className="project-about" aria-labelledby="about-title">
          <h2 id="about-title">About</h2>
          {logline && <p className="manage-logline">{logline}</p>}
          {story ? <FoldedText text={story} /> : <p className="manage-story">The creator hasn’t written about it yet.</p>}
        </section>
      </div>
    </>
  )
}

/** Project Details: only what the creator filled in */
export function ProjectFacts({ project }) {
  const rows = filmDetails(project)
  if (rows.length === 0) return null
  return (
    <section className="project-facts" aria-labelledby="facts-title">
      <h2 id="facts-title">Project Details</h2>
      <dl>
        {rows.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
    </section>
  )
}

/** Grey stand-ins in the same places, while the project loads */
export function ProjectWaiting() {
  return (
    <main className="manage" role="status" aria-label="Loading project details">
      <div className="project-film" aria-hidden="true">
        <div className="project-picture"><span className="mine-poster mine-waiting" /></div>
        <div className="project-words manage-waiting"><span className="mine-waiting" /><span className="mine-waiting" /><span className="mine-waiting" /></div>
        <div className="project-roles manage-waiting"><span className="mine-waiting" /><span className="mine-waiting" /><span className="mine-waiting" /></div>
      </div>
    </main>
  )
}
