import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PhotoOrInitial } from '../site/PhotoOrInitial'
import { formatMonth } from './exploreFilters'

/**
 * One project. Laptops and tablets show its whole poster with a few words below, and the rest over the poster while
 * somebody points at it. Phones show a small poster beside the text. CSS shows one of the two.
 */
export function ProjectCard({ project, eager }) {
  const month = formatMonth(project.createdAt)
  const genre = project.genre || 'Film'
  const path = `/project/${project.id}`

  return (
    <>
      <Link to={path} className="explore-film">
        <span className="explore-picture">
          <Poster src={project.poster} title={project.title} eager={eager} />
          <span className="explore-about">
            {project.logline && <span className="explore-story">{project.logline}</span>}
            <span className="explore-about-last">
              <span>{project.creator && `by ${project.creator.name}`}</span>
              <span>{month}</span>
            </span>
          </span>
        </span>
        <strong>{project.title}</strong>
        <span className="explore-line explore-dim">{genre}, {project.location}</span>
        {project.status !== 'Open' && <span className="explore-line" data-status={project.status}>{project.status}</span>}
      </Link>

      <Link to={path} className="explore-small">
        <Poster src={project.poster} title={project.title} eager={eager} />
        <span className="explore-small-text">
          <span className="explore-small-top">
            <span data-status={project.status}>{project.status}</span>
            {month && <span className="explore-small-date">{month}</span>}
          </span>
          <strong>{project.title}</strong>
          <span className="explore-dim">{genre}, {project.location}</span>
          {project.logline && <span className="explore-small-story">{project.logline}</span>}
          <Creator creator={project.creator} />
        </span>
      </Link>
    </>
  )
}

/** The grey stand-in shown while projects load */
export function ProjectCardWaiting() {
  return (
    <>
      <div className="explore-film" aria-hidden="true">
        <span className="explore-picture explore-waiting" />
        <span className="explore-waiting explore-waiting-line" style={{ width: '75%' }} />
        <span className="explore-waiting explore-waiting-line" style={{ width: '50%' }} />
      </div>
      <div className="explore-small" aria-hidden="true">
        <span className="explore-poster explore-waiting" />
        <span className="explore-small-text">
          <span className="explore-waiting explore-waiting-line" style={{ width: '40%' }} />
          <span className="explore-waiting explore-waiting-line" style={{ width: '85%', height: '2em' }} />
          <span className="explore-waiting explore-waiting-line" style={{ width: '60%' }} />
          <span className="explore-waiting explore-waiting-line" style={{ width: '95%' }} />
        </span>
      </div>
    </>
  )
}

/** The poster. Without one, or if it fails to load, the film's name on a green panel. */
function Poster({ src, title, eager }) {
  const [failed, setFailed] = useState(false)
  if (!src || failed) {
    return <span className="explore-poster explore-poster--none" aria-hidden="true"><span>{title}</span></span>
  }
  return (
    <img
      className="explore-poster"
      src={src}
      alt=""
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setFailed(true)}
    />
  )
}

function Creator({ creator }) {
  if (!creator) return <span className="explore-by" />
  return (
    <span className="explore-by">
      <i aria-hidden="true"><PhotoOrInitial src={creator.photo} name={creator.name} /></i>
      <span>by {creator.name}</span>
    </span>
  )
}
