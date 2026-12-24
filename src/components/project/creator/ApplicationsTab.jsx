import { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { upperFirst } from '../../home/cardText'
import { PhotoOrInitial } from '../../site/PhotoOrInitial'
import { APPLICATION_STATUSES, countByStatus, filterApplications, isRoleFull, noApplicationsText, roleNames } from './creatorPage'
import { ManageBlank, ManageWaiting } from './ManageBlank'

/**
 * The people who applied, with a filter
 * @param filter - { status, role }; an empty role means every role
 * @param deciding - { id, decision } of the application that is being accepted or rejected right now, or null
 */
export function ApplicationsTab({ project, failed, loading, filter, deciding, onFilter, onShowAll, onAccept, onReject, onResume, onRetry }) {
  return (
    <section className="manage-applications">
      <div className="project-bar">
        <h2 id="manage-title" className="project-heading" tabIndex={-1}>Applications</h2>
        {project.applicants && <p>{project.applicants.length} received</p>}
      </div>
      {loading ? (
        <ManageWaiting label="Loading applications" />
      ) : failed ? (
        <ManageBlank
          title="Unable to load applications"
          text="There was an issue fetching applicant records for this project."
        >
          <button type="button" className="site-button" onClick={onRetry}>Retry Applications</button>
        </ManageBlank>
      ) : (
        <>
          <Filter project={project} filter={filter} onFilter={onFilter} />
          <ApplicationList
            project={project}
            filter={filter}
            deciding={deciding}
            onShowAll={onShowAll}
            onAccept={onAccept}
            onReject={onReject}
            onResume={onResume}
          />
        </>
      )}
    </section>
  )
}

/** The status as buttons, or as a second list on phones */
function Filter({ project, filter, onFilter }) {
  const statuses = APPLICATION_STATUSES.map(({ value, name }) => ({ value, text: `${name} ${countByStatus(project, value)}` }))
  return (
    <div className="manage-filter">
      <div className="manage-statuses" role="group" aria-label="Show applications by status">
        {statuses.map(({ value, text }) => (
          <button
            key={value}
            type="button"
            aria-pressed={filter.status === value}
            onClick={() => onFilter({ ...filter, status: value })}
          >
            {text}
          </button>
        ))}
      </div>
      <select
        className="manage-select manage-status-select"
        aria-label="Status"
        value={filter.status}
        onChange={(e) => onFilter({ ...filter, status: e.target.value })}
      >
        {statuses.map(({ value, text }) => <option key={value} value={value}>{text}</option>)}
      </select>
      <select
        className="manage-select"
        aria-label="Role"
        value={filter.role}
        onChange={(e) => onFilter({ ...filter, role: e.target.value })}
      >
        <option value="">All Roles</option>
        {roleNames(project).map((name) => <option key={name} value={name}>{name}</option>)}
      </select>
    </div>
  )
}

function ApplicationList({ project, filter, deciding, onShowAll, onAccept, onReject, onResume }) {
  const shown = filterApplications(project, filter)
  if (shown.length === 0) {
    return (
      <ManageBlank title={noApplicationsText(project, filter)}>
        {project.applicants.length > 0 && (
          <button type="button" className="site-button site-button--line" onClick={onShowAll}>
            See All Applications
          </button>
        )}
      </ManageBlank>
    )
  }
  return (
    <ul className="manage-list">
      {shown.map((application) => (
        <li key={application.id} className="manage-application">
          <span className="project-face" aria-hidden="true">
            <PhotoOrInitial src={application.avatar} name={application.name} />
          </span>
          <div className="manage-who">
            <strong><Link to={`/profile/${application.applicant_id}`}>{upperFirst(application.name)}</Link></strong>
            <span className="manage-role">{application.role}</span>
            <span className="manage-from">
              {application.location && <span>{upperFirst(application.location)}</span>}
              {application.resumeUrl && (
                <button
                  type="button"
                  className="manage-link"
                  aria-label={`Open the resume of ${upperFirst(application.name)}`}
                  onClick={() => onResume(application)}
                >
                  Resume
                </button>
              )}
            </span>
          </div>
          {application.message && <Pitch text={application.message} />}
          <Decision
            application={application}
            isFull={isRoleFull(project, application)}
            deciding={deciding}
            onAccept={onAccept}
            onReject={onReject}
          />
        </li>
      ))}
    </ul>
  )
}

/** Their message: three lines, and "Read More" when there is more */
function Pitch({ text }) {
  const [open, setOpen] = useState(false)
  const [isCut, setIsCut] = useState(false)
  const textRef = useRef(null)

  useLayoutEffect(() => {
    if (open) return
    const p = textRef.current
    const measure = () => setIsCut(p.scrollHeight > p.clientHeight + 1)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(p)
    return () => observer.disconnect()
  }, [text, open])

  return (
    <div className="manage-pitch" data-open={open || undefined}>
      <p ref={textRef}>{text}</p>
      {(open || isCut) && (
        <button type="button" className="manage-link" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Show Less' : 'Read More'}
        </button>
      )}
    </div>
  )
}

const DECIDED = { accepted: 'Accepted', rejected: 'Rejected', withdrawn: 'Withdrawn' }

function Decision({ application, isFull, deciding, onAccept, onReject }) {
  if (application.status !== 'pending') {
    return (
      <div className="manage-decision">
        <span className="manage-decided" data-status={application.status}>
          {DECIDED[application.status] || upperFirst(application.status)}
        </span>
      </div>
    )
  }
  const name = upperFirst(application.name)
  const current = deciding?.id === application.id ? deciding.decision : null
  return (
    <div className="manage-decision">
      {isFull && <span className="manage-full" id={`full-${application.id}`}>This role is already filled</span>}
      <button
        type="button"
        className="site-button site-button--line"
        aria-label={`Reject ${name}`}
        aria-disabled={Boolean(deciding)}
        onClick={() => onReject(application)}
      >
        {current === 'reject' ? 'Rejecting…' : 'Reject'}
      </button>
      <button
        type="button"
        className="site-button"
        aria-label={`Accept ${name}`}
        aria-describedby={isFull ? `full-${application.id}` : undefined}
        aria-disabled={Boolean(deciding)}
        disabled={isFull}
        onClick={() => onAccept(application)}
      >
        {current === 'accept' ? 'Accepting…' : 'Accept'}
      </button>
    </div>
  )
}
