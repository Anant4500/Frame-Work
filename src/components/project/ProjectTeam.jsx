import { Link } from 'react-router-dom'
import { countText } from '../explore/exploreFilters'
import { PhotoOrInitial } from '../site/PhotoOrInitial'

/** The team half of the last screen */
export function ProjectTeam({ members, failed, retrying, onRetry }) {
  return (
    <div className="project-team">
      <div className="project-bar">
        <h2 className="project-heading">Team &amp; Credits</h2>
        <p>{failed ? 'Team roster unavailable' : `${countText(members.length, 'collaborator')} announced`}</p>
      </div>
      {members.length > 0 ? (
        <ul className="project-people">
          {members.map((person) => (
            <li key={person.id}>
              <Link to={`/profile/${person.id}`}>
                <span className={person.isDirector ? 'project-face project-face--gold' : 'project-face'} aria-hidden="true">
                  <PhotoOrInitial src={person.photo} name={person.name} />
                </span>
                <span className="project-person">
                  <strong>{person.name}</strong>
                  <span>{person.line}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        !failed && <p className="project-dim">No collaborators have been announced yet.</p>
      )}
      {failed && (
        <button
          type="button"
          className="site-button site-button--line project-team-retry"
          aria-label="Retry loading the team"
          aria-disabled={retrying}
          onClick={() => !retrying && onRetry()}
        >
          {retrying ? 'Retrying…' : 'Retry'}
        </button>
      )}
    </div>
  )
}
