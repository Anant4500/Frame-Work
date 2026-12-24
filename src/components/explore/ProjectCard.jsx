import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PhotoOrInitial } from '../site/PhotoOrInitial'
import { countText, formatMonth, roleChips } from './exploreFilters'

/**
 * One project. Laptops and tablets show the large poster card, phones the small one beside its text;
 * CSS shows one of the two.
 */
export function ProjectCard({ project, eager }) {
  const chips = roleChips(project.roles)
  const month = formatMonth(project.createdAt)
  const genre = project.genre || 'Film'
  const path = `/project/${project.id}`

  return (
    <>
      <Link to={path} className="explore-film">
        <span className="explore-film-picture">
          <Poster src={project.poster} title={project.title} eager={eager} />
        </span>
        <span className="explore-film-tags">
          <span className="explore-tag">{genre}</span>
          <span className="explore-tag explore-tag--status" data-status={project.status}>{project.status}</span>
        </span>
        <span className="explore-film-info">
          <strong>{project.title}</strong>
          <span className="explore-film-where">{[project.location, month].filter(Boolean).join(', ')}</span>
          <span className="explore-film-story">{project.logline}</span>
          {chips.first ? (
            <span className={chips.mid ? 'explore-film-roles is-mid' : 'explore-film-roles'}>
              <span className="explore-film-needs">Needs</span>
              <span className="explore-role">{chips.first}</span>
              {chips.second && <span className="explore-role explore-role--second">{chips.second}</span>}
              {chips.more > 0 && <span className="explore-role-more">+{chips.more}</span>}
              {chips.moreAfterFirst > 0 && (
                <span className="explore-role-more explore-role-more--narrow">+{chips.moreAfterFirst}</span>
              )}
            </span>
          ) : (
            <span className="explore-film-roles"><span className="explore-film-noroles">No open roles</span></span>
          )}
          <span className="explore-film-last">
            <Creator creator={project.creator} />
            <span className="explore-view">View Project</span>
          </span>
        </span>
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
          <span className="explore-small-needs">
            {chips.first ? (
              <><span className="explore-dim">{countText(chips.all.length, 'role')}:</span> {chips.all.join(', ')}</>
            ) : (
              <span className="explore-dim">No open roles</span>
            )}
          </span>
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
      <div className="explore-film explore-waiting" aria-hidden="true" />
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
