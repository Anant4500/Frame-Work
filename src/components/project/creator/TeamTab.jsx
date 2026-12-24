import { Link } from 'react-router-dom'
import { countText } from '../../explore/exploreFilters'
import { PhotoOrInitial } from '../../site/PhotoOrInitial'
import { teamSeats } from './creatorPage'
import { ManageBlank, ManageWaiting } from './ManageBlank'
import { ReviewLink } from './ReviewLink'

/** Everyone on the team, and the places that are still empty */
export function TeamTab({ project, failed, loading, onReview, onSeeApplications, onRetry }) {
  const { layout, members, open, openText } = teamSeats(project)

  return (
    <section className="manage-team">
      <div className="project-bar">
        <h2 id="manage-title" className="project-heading" tabIndex={-1}>Team</h2>
        <div className="manage-bar-end">
          {!loading && <p>{failed ? 'Team unavailable' : countText(members.length, 'collaborator')}</p>}
          <Link to={`/project/${project.id}/team-chat`} className="site-button site-button--line">Team Chat</Link>
        </div>
      </div>
      {loading ? (
        <ManageWaiting label="Loading the team" />
      ) : failed ? (
        <ManageBlank title="Unable to load team members" text="Team collaborator records could not be retrieved.">
          <button type="button" className="site-button" onClick={onRetry}>Retry</button>
        </ManageBlank>
      ) : members.length === 0 ? (
        <ManageBlank title="No team members yet." text="Accepted collaborators will appear here.">
          <button type="button" className="site-button" onClick={onSeeApplications}>View Applications</button>
        </ManageBlank>
      ) : (
        <>
          <ul className="manage-seats" data-layout={layout} data-count={members.length + open.length}>
            {members.map((member) => (
              <li key={member.id} className="manage-seat">
                <span className="manage-seat-picture" aria-hidden="true">
                  <PhotoOrInitial src={member.photo} name={member.name} />
                </span>
                <div>
                  <strong><Link to={`/profile/${member.personId}`}>{member.name}</Link></strong>
                  <span className="manage-seat-text">{member.line}</span>
                </div>
              </li>
            ))}
            {open.map((seat) => (
              <li key={seat.id} className="manage-seat is-open">
                <span className="manage-seat-picture" aria-hidden="true"><SomeoneMissing /></span>
                <div>
                  <strong>{seat.name}</strong>
                  <span className="manage-seat-text">
                    <span>{seat.line}</span>
                    <ReviewLink role={seat.name} waiting={seat.waiting} onReview={onReview} />
                  </span>
                </div>
              </li>
            ))}
          </ul>
          {layout === 'lines' && openText && <p className="manage-seats-left">{openText}</p>}
        </>
      )}
    </section>
  )
}

function SomeoneMissing() {
  return (
    <svg viewBox="0 0 200 190" fill="none" stroke="#4F5C5A" strokeWidth="3" strokeDasharray="9 8">
      <path d="M100 18c23 0 37 16 37 41 0 28-16 49-37 49S63 87 63 59c0-25 14-41 37-41z" />
      <path d="M12 190c3-44 32-61 70-68 10 12 26 12 36 0 38 7 67 24 70 68" />
    </svg>
  )
}
