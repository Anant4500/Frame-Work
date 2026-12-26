import { Link } from 'react-router-dom'
import { shortRole, upperFirst } from '../home/cardText'
import { isRoleFull } from '../project/creator/creatorPage'
import { PhotoOrInitial } from '../site/PhotoOrInitial'
import { ApplicationDialog } from './ApplicationDialog'
import { ANSWERS, formatDay } from './minePage'

/** The whole application of somebody, in a window */
export function ApplicantDialog({ entry, deciding, onAccept, onReject, onResume, onClose }) {
  const { film, application } = entry
  const closeAnd = (act) => () => {
    onClose()
    act(entry)
  }
  return (
    <ApplicationDialog
      title={upperFirst(application.name)}
      face={<Face application={application} />}
      facts={whereAndWhen(application)}
      film={film}
      role={application.role}
      message={application.message}
      links={
        <>
          {application.resumeUrl && (
            <button type="button" className="site-underlined" onClick={() => onResume(entry)}>Open Resume</button>
          )}
          <Link to={`/profile/${application.applicant_id}`} className="site-underlined">See Profile</Link>
        </>
      }
      onClose={onClose}
    >
      {application.status === 'pending' && (
        <Decision large entry={entry} deciding={deciding} onReject={closeAnd(onReject)} onAccept={closeAnd(onAccept)} />
      )}
    </ApplicationDialog>
  )
}

/** "Pune, applied 20 December" */
function whereAndWhen({ location, created_at: date }) {
  const day = formatDay(date, 'long')
  return upperFirst([upperFirst(location), day && `applied ${day}`].filter(Boolean).join(', '))
}

function Face({ application }) {
  return <span className="desk-face" aria-hidden="true"><PhotoOrInitial src={application.avatar} name={application.name} /></span>
}

/**
 * Somebody who applied, as one line of a list with the class "desk-list"
 * @param entry - { film, application, repeated }
 * @param viewLabel - what the button for the whole application is called
 * @param answers - what is written in place of the buttons once it is decided
 */
export function Applicant({ entry, deciding, viewLabel = 'View Application', answers = ANSWERS, onView, onAccept, onReject }) {
  const { application, repeated } = entry
  const name = upperFirst(application.name)
  return (
    <>
      <Face application={application} />
      <div className="desk-who">
        <h3><Link to={`/profile/${application.applicant_id}`}>{name}</Link></h3>
        {/* Somebody who applied more than once has more than one row: only the role tells them apart */}
        {repeated && <p>{shortRole(application.role)}</p>}
      </div>
      <button type="button" className="site-underlined desk-view" aria-label={`${viewLabel} of ${name}`} onClick={() => onView(entry)}>
        {viewLabel}
      </button>
      {application.status === 'pending' ? (
        <Decision entry={entry} deciding={deciding} onAccept={onAccept} onReject={onReject} />
      ) : (
        <p className="desk-answer" data-status={application.status}>{answers[application.status] || upperFirst(application.status)}</p>
      )}
    </>
  )
}

/** @param large - in the window, where both are buttons of the same size */
function Decision({ entry, large, deciding, onAccept, onReject }) {
  const { film, application } = entry
  const who = `${upperFirst(application.name)} as ${shortRole(application.role)}`
  const isFull = isRoleFull(film, application)
  const current = deciding?.id === application.id ? deciding.decision : null
  return (
    <div className={large ? 'mine-application-answer' : 'desk-decision'}>
      {isFull && <p>{large ? 'This role is already filled' : 'Role filled'}</p>}
      <button
        type="button"
        className={large ? 'site-button site-button--line' : 'site-underlined'}
        aria-label={`Reject ${who}`}
        aria-disabled={Boolean(deciding)}
        onClick={() => onReject(entry)}
      >
        {current === 'reject' ? 'Rejecting…' : 'Reject'}
      </button>
      {!isFull && (
        <button
          type="button"
          className="site-button"
          aria-label={`Accept ${who}`}
          aria-disabled={Boolean(deciding)}
          onClick={() => onAccept(entry)}
        >
          {current === 'accept' ? 'Accepting…' : 'Accept'}
        </button>
      )}
    </div>
  )
}
