import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { openWhenReady } from '../../utils/openWhenReady'
import { createResumeLink } from '../../utils/resumeLink'
import { shortRole, upperFirst } from '../home/cardText'
import { AcceptDialog } from '../project/creator/AcceptDialog'
import { afterDecision, isRoleFull, rivalsFor } from '../project/creator/creatorPage'
import { decideApplication } from '../project/creator/creatorRequests'
import { PhotoOrInitial } from '../site/PhotoOrInitial'
import { ApplicationDialog } from './ApplicationDialog'
import { ANSWERS, applicationsByAnswer, formatDay, waitingTitle, withRepeats } from './minePage'
import { ShortList } from './ShortList'

/**
 * Everyone who applied to the creator's films: the ones waiting for an answer, or past applications
 * @param list - the films, as useAsyncList returns them
 */
export function People({ list, say }) {
  const { items: films, setItems: setFilms, reload } = list
  const { waiting, past } = useMemo(() => applicationsByAnswer(films), [films])
  const [showsPast, setShowsPast] = useState(false)
  const [viewing, setViewing] = useState(null) // { film, application } that is open in a window
  const [asking, setAsking] = useState(null) // the same, with `rivals`, when it would take the last place of its role
  const [deciding, setDeciding] = useState(null) // { id, decision } while an application is being accepted or rejected
  const [changes, setChanges] = useState(0)
  const [retrying, setRetrying] = useState(false)
  const titleRef = useRef(null)
  const failed = films.some((film) => !film.applicants)
  const shown = useMemo(
    () => withRepeats(showsPast ? past : waiting).map((entry) => ({ ...entry, id: entry.application.id })),
    [showsPast, past, waiting],
  )

  // The button that was used can be gone afterwards; then the title takes over the keyboard
  useEffect(() => {
    if (changes > 0 && document.activeElement === document.body) titleRef.current.focus({ preventScroll: true })
  }, [changes])

  const decide = async ({ film, application }, decision) => {
    if (deciding) return
    setDeciding({ id: application.id, decision })
    const result = await decideApplication(application.id, decision)
    setAsking(null)
    if (result.ok) {
      const name = upperFirst(application.name)
      say(decision === 'accept' ? `${name} is now your ${shortRole(application.role)}.` : `You turned down ${name}.`)
      setFilms((prev) => prev.map((f) => (f.id === film.id && f.applicants ? afterDecision(f, application, decision) : f)))
    } else {
      say(result.message)
    }
    await reload({ quiet: true })
    setDeciding(null)
    setChanges((n) => n + 1)
  }

  const accept = (entry) => {
    if (deciding) return
    const rivals = rivalsFor(entry.film, entry.application)
    if (rivals.length > 0) setAsking({ ...entry, rivals })
    else decide(entry, 'accept')
  }

  const reject = (entry) => decide(entry, 'reject')

  const openResume = async ({ application }) => {
    const opened = await openWhenReady(() => createResumeLink(application.resumeUrl))
    if (!opened) say('We couldn’t open the resume. Please try again.')
  }

  const retry = async () => {
    if (retrying) return
    setRetrying(true)
    await reload({ quiet: true })
    setRetrying(false)
    setChanges((n) => n + 1)
  }

  const switchList = () => {
    setShowsPast(!showsPast)
    setChanges((n) => n + 1)
  }

  const otherList = (showsPast || past.length > 0) && (
    <button type="button" className="site-underlined" onClick={switchList}>
      {!showsPast ? 'Past applications' : waiting.length > 0 ? 'See who’s waiting' : 'New applications'}
    </button>
  )

  const closeAnd = (act) => (entry) => {
    setViewing(null)
    act(entry)
  }

  return (
    <section className="desk-people" aria-labelledby="people-title">
      <div className="desk-people-head">
        <h2 id="people-title" tabIndex={-1} ref={titleRef}>
          {failed ? 'We couldn’t load your applications' : showsPast ? 'Past applications' : waitingTitle(waiting, films.length)}
        </h2>
      </div>
      {failed ? (
        <div className="desk-none">
          <p>Check your internet connection and try again.</p>
          <button type="button" className="site-button site-button--line" aria-disabled={retrying} onClick={retry}>
            {retrying ? 'Trying…' : 'Try Again'}
          </button>
        </div>
      ) : shown.length === 0 ? (
        <div className="desk-none">
          <p>When someone wants to join one of your films, you’ll see them here.</p>
          {otherList && <p>{otherList}</p>}
        </div>
      ) : (
        <ShortList
          key={showsPast ? 'past' : 'waiting'}
          className="desk-list"
          items={shown}
          seeAll={`See all ${shown.length}`}
          renderItem={(entry) => <Person entry={entry} deciding={deciding} onView={setViewing} onAccept={accept} onReject={reject} />}
        >
          {otherList}
        </ShortList>
      )}

      {viewing && (
        <ApplicationDialog
          title={upperFirst(viewing.application.name)}
          face={<Face application={viewing.application} />}
          facts={whereAndWhen(viewing.application)}
          film={viewing.film}
          role={viewing.application.role}
          message={viewing.application.message}
          links={
            <>
              {viewing.application.resumeUrl && (
                <button type="button" className="site-underlined" onClick={() => openResume(viewing)}>Open Resume</button>
              )}
              <Link to={`/profile/${viewing.application.applicant_id}`} className="site-underlined">See Profile</Link>
            </>
          }
          onClose={() => setViewing(null)}
        >
          {viewing.application.status === 'pending' && (
            <Decision large entry={viewing} deciding={deciding} onReject={closeAnd(reject)} onAccept={closeAnd(accept)} />
          )}
        </ApplicationDialog>
      )}
      {asking && (
        <AcceptDialog
          application={asking.application}
          rivals={asking.rivals}
          film={asking.film.title}
          accepting={Boolean(deciding)}
          onAccept={() => decide(asking, 'accept')}
          onClose={() => setAsking(null)}
        />
      )}
    </section>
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

function Person({ entry, deciding, onView, onAccept, onReject }) {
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
      <button type="button" className="site-underlined desk-view" aria-label={`View Application of ${name}`} onClick={() => onView(entry)}>
        View Application
      </button>
      {application.status === 'pending' ? (
        <Decision entry={entry} deciding={deciding} onAccept={onAccept} onReject={onReject} />
      ) : (
        <p className="desk-answer" data-status={application.status}>{ANSWERS[application.status] || upperFirst(application.status)}</p>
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
