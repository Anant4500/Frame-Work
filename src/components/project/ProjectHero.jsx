import { useCallback, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useScreenFit } from '../../hooks/useScreenFit'
import { upperFirst } from '../home/cardText'
import { PhotoOrInitial } from '../site/PhotoOrInitial'
import { isRecruiting, projectFacts } from './projectPage'

function titleSize(title) {
  if (title.length > 44) return 'longest'
  return title.length > 20 ? 'long' : undefined
}

/** How far the text may shrink, step by step, when a very long title or long facts need more than the screen */
const FITS = [1, .9, .8, .7, .6]

function fitHero(section) {
  const text = section.querySelector('.project-say')
  const poster = section.querySelector('.project-poster')
  for (const fit of FITS) {
    section.style.setProperty('--fit', String(fit))
    // On phones the text takes what it needs and the poster gets the rest, which should not be too little
    if (text.scrollHeight <= text.clientHeight + 1 && poster.offsetHeight >= section.offsetHeight * .25) return
  }
}

const VISITOR_TRAIL = [['/', 'Home'], ['/explore', 'Explore']]

/**
 * The opening screen: the whole poster, with its own colours glowing behind it, and what the film is
 * @param trail - the pages above this one, as [address, name]
 * @param credit - whether to name the creator; not on their own page
 * @param children - the buttons
 */
export function ProjectHero({ project, trail = VISITOR_TRAIL, credit = true, children }) {
  const [failedPoster, setFailedPoster] = useState(null) // the address of a poster that could not be loaded
  const sectionRef = useRef(null)
  const poster = project.poster_url === failedPoster ? null : project.poster_url
  const creator = credit ? project.creator : null
  const creatorId = creator?.id || project.creator_id

  const fit = useCallback(() => fitHero(sectionRef.current), [])
  useScreenFit(sectionRef, fit, project)

  return (
    <section className="project-hero" aria-labelledby="project-title" ref={sectionRef}>
      <div className="project-glow" aria-hidden="true">{poster && <img src={poster} alt="" />}</div>
      <div className="project-lead">
        <div className="project-say">
          <nav className="project-crumb" aria-label="Breadcrumb">
            <ol>
              {trail.map(([to, name]) => <li key={to}><Link to={to}>{name}</Link></li>)}
              <li aria-current="page">{project.title}</li>
            </ol>
          </nav>
          <div className="project-middle">
            <p className="project-status" data-status={project.status}>
              {isRecruiting(project) ? 'Actively Recruiting' : project.status}
            </p>
            <h1 id="project-title" data-size={titleSize(project.title)}>{project.title}</h1>
            {project.logline && <p className="project-logline">{project.logline}</p>}
            <dl className="project-facts">
              {projectFacts(project).map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <div className="project-actions">{children}</div>
          </div>
          {creator && creatorId && (
            <Link to={`/profile/${creatorId}`} className="project-by">
              <span className="project-face" aria-hidden="true">
                <PhotoOrInitial src={creator.avatar} name={creator.name} />
              </span>
              <span className="project-by-name">by {upperFirst(creator.name)}</span>
            </Link>
          )}
        </div>
        {poster ? (
          <img
            className="project-poster"
            src={poster}
            alt={`Poster for ${project.title}`}
            fetchPriority="high"
            onError={() => setFailedPoster(poster)}
          />
        ) : (
          <div className="project-poster project-poster--none" aria-hidden="true"><span>{project.title}</span></div>
        )}
      </div>
    </section>
  )
}

/** Grey stand-ins in the same places, while the project loads */
export function ProjectHeroWaiting() {
  return (
    <section className="project-hero" role="status" aria-label="Loading project details">
      <div className="project-lead" aria-hidden="true">
        <div className="project-say">
          <div className="project-middle project-waiting-lines">
            <span className="project-waiting" />
            <span className="project-waiting" />
            <span className="project-waiting" />
            <span className="project-waiting" />
          </div>
        </div>
        <div className="project-poster project-waiting" />
      </div>
    </section>
  )
}
