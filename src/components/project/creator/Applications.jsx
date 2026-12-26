import { useMemo, useState } from 'react'
import { Applicant, ApplicantDialog } from '../../mine/Applicant'
import { withRepeats } from '../../mine/minePage'
import { APPLICATION_STATUSES, countByStatus, filterApplications, noApplicationsText, roleNames } from './creatorPage'
import { ManageBlank, ManageWaiting } from '../ManageBlank'

const ANSWERS = { accepted: 'Accepted', rejected: 'Rejected', withdrawn: 'Withdrawn' }

/**
 * The people who applied, with a filter
 * @param filter - { status, role }; an empty role means every role
 * @param deciding - { id, decision } of the application that is being accepted or rejected right now, or null
 */
export function Applications({ project, failed, loading, filter, deciding, onFilter, onShowAll, onAccept, onReject, onResume, onRetry }) {
  const [viewing, setViewing] = useState(null)
  const known = !failed && !loading
  const shown = useMemo(() => {
    const film = { ...project, poster: project.poster_url }
    return withRepeats(filterApplications(project, filter).map((application) => ({ film, application })))
  }, [project, filter])
  const accept = ({ application }) => onAccept(application)
  const reject = ({ application }) => onReject(application)

  return (
    <section className="manage-applications" aria-labelledby="manage-title">
      <div className="manage-head">
        <h2 id="manage-title" tabIndex={-1}>Applications</h2>
        {known && (
          <select className="manage-rolefilter" aria-label="Role" value={filter.role} onChange={(e) => onFilter({ ...filter, role: e.target.value })}>
            <option value="">All Roles</option>
            {roleNames(project).map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        )}
      </div>
      {loading && <ManageWaiting label="Loading applications" />}
      {failed && !loading && (
        <ManageBlank title="We couldn’t load the applications." text="Check your internet connection and try again.">
          <button type="button" className="site-button site-button--line" onClick={onRetry}>Try Again</button>
        </ManageBlank>
      )}
      {known && (
        <>
          <div className="manage-bar">
            <div className="manage-pick" role="group" aria-label="Show applications by status">
              {APPLICATION_STATUSES.map(({ value, name }) => (
                <button key={value} type="button" aria-pressed={filter.status === value} onClick={() => onFilter({ ...filter, status: value })}>
                  {name} {countByStatus(project, value)}
                </button>
              ))}
            </div>
            <p className="manage-received">{project.applicants.length} received</p>
          </div>
          {shown.length === 0 ? (
            <ManageBlank title={noApplicationsText(project, filter)}>
              {project.applicants.length > 0 && (
                <button type="button" className="site-button site-button--line" onClick={onShowAll}>See All Applications</button>
              )}
            </ManageBlank>
          ) : (
            <ul className="desk-list">
              {shown.map((entry) => (
                <li key={entry.application.id}>
                  <Applicant
                    entry={entry}
                    deciding={deciding}
                    viewLabel="View Details"
                    answers={ANSWERS}
                    onView={setViewing}
                    onAccept={accept}
                    onReject={reject}
                  />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {viewing && (
        <ApplicantDialog
          entry={viewing}
          deciding={deciding}
          onAccept={accept}
          onReject={reject}
          onResume={({ application }) => onResume(application)}
          onClose={() => setViewing(null)}
        />
      )}
    </section>
  )
}
