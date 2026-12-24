import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { openWhenReady } from '../../utils/openWhenReady'
import { createResumeLink } from '../../utils/resumeLink'
import { shortRole, upperFirst } from '../home/cardText'
import { AcceptDialog } from '../project/creator/AcceptDialog'
import { afterDecision, isRoleFull, rivalsFor } from '../project/creator/creatorPage'
import { decideApplication } from '../project/creator/creatorRequests'
import { PhotoOrInitial } from '../site/PhotoOrInitial'
import { MessageDialog } from './MessageDialog'
import { ANSWERS, applicationsByAnswer, formatDay, waitingTitle } from './minePage'
import { ShortList } from './ShortList'

/**
 * Everyone who applied to the creator's films: the ones waiting for an answer, or past applications
 * @param list - the films, as useAsyncList returns them
 */
export function People({ list, say }) {
  const { items: films, setItems: setFilms, reload } = list
  const { waiting, past } = useMemo(() => applicationsByAnswer(films), [films])
  const [showsPast, setShowsPast] = useState(false)
  const [reading, setReading] = useState(null) // { film, application } whose message is open
  const [asking, setAsking] = useState(null) // the same, with `rivals`, when it would take the last place of its role
  const [deciding, setDeciding] = useState(null) // { id, decision } while an application is being accepted or rejected
  const [changes, setChanges] = useState(0)
  const [retrying, setRetrying] = useState(false)
  const titleRef = useRef(null)
  const failed = films.some((film) => !film.applicants)
  const shown = useMemo(
    () => (showsPast ? past : waiting).map((entry) => ({ ...entry, id: entry.application.id })),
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
      say(decision === 'accept' ? 'Applicant accepted!' : 'Application rejected.')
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

  return (
    <section className="mine-people" data-empty={failed || shown.length === 0 || undefined} aria-labelledby="people-title">
      <h2 id="people-title" className="mine-heading" tabIndex={-1} ref={titleRef}>
        {failed ? 'We couldn’t load your applications' : showsPast ? 'Past applications' : waitingTitle(waiting, films.length)}
      </h2>
      {failed ? (
        <>
          <p className="mine-none">Check your internet connection and try again.</p>
          <button type="button" className="site-button site-button--line" aria-disabled={retrying} onClick={retry}>
            {retrying ? 'Trying…' : 'Try Again'}
          </button>
        </>
      ) : shown.length === 0 ? (
        <>
          <p className="mine-none">When someone wants to join one of your films, you’ll see them here.</p>
          <p className="mine-links">{otherList}</p>
        </>
      ) : (
        <ShortList
          key={showsPast ? 'past' : 'waiting'}
          className="mine-applicants"
          items={shown}
          seeAll={`See all ${shown.length}`}
          renderItem={(entry) => (
            <Person entry={entry} deciding={deciding} onRead={setReading} onResume={openResume} onAccept={accept} onReject={reject} />
          )}
        >
          {otherList}
        </ShortList>
      )}

      {reading && (
        <MessageDialog
          title={upperFirst(reading.application.name)}
          from={[
            `${reading.application.role}, ${reading.film.title}`,
            whereAndWhen(reading.application, 'long'),
          ]}
          message={reading.application.message}
          links={
            <>
              {reading.application.resumeUrl && (
                <button type="button" className="site-underlined" onClick={() => openResume(reading)}>Open resume</button>
              )}
              <Link to={`/profile/${reading.application.applicant_id}`} className="site-underlined">See profile</Link>
            </>
          }
          onClose={() => setReading(null)}
        >
          {reading.application.status === 'pending' && (
            <Decision
              entry={reading}
              deciding={deciding}
              onReject={(entry) => {
                setReading(null)
                reject(entry)
              }}
              onAccept={(entry) => {
                setReading(null)
                accept(entry)
              }}
            />
          )}
        </MessageDialog>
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

/** "Pune, 20 Dec", or "Pune, applied 20 December" */
function whereAndWhen({ location, created_at: date }, length = 'short') {
  const day = formatDay(date, length)
  return [upperFirst(location), length === 'long' && day ? `applied ${day}` : day].filter(Boolean).join(', ')
}

function Person({ entry, deciding, onRead, onResume, onAccept, onReject }) {
  const { film, application } = entry
  const name = upperFirst(application.name)
  return (
    <>
      <span className="mine-face" aria-hidden="true"><PhotoOrInitial src={application.avatar} name={application.name} /></span>
      <div className="mine-who">
        <h3><Link to={`/profile/${application.applicant_id}`}>{name}</Link></h3>
        <p>{shortRole(application.role)}, <Link to={`/project/${film.id}`}>{film.title}</Link></p>
        <p className="mine-links">
          {application.message && (
            <button type="button" className="site-underlined" aria-label={`Read Message from ${name}`} onClick={() => onRead(entry)}>
              Read Message
            </button>
          )}
          {application.resumeUrl && (
            <button type="button" className="site-underlined" aria-label={`Resume of ${name}`} onClick={() => onResume(entry)}>
              Resume
            </button>
          )}
          <span className="mine-dim">{whereAndWhen(application)}</span>
        </p>
      </div>
      <p className="mine-pitch">{application.message}</p>
      {application.status === 'pending' ? (
        <Decision entry={entry} deciding={deciding} onAccept={onAccept} onReject={onReject} />
      ) : (
        <p className="mine-answer" data-status={application.status}>{ANSWERS[application.status] || upperFirst(application.status)}</p>
      )}
    </>
  )
}

function Decision({ entry, deciding, onAccept, onReject }) {
  const { film, application } = entry
  const name = upperFirst(application.name)
  const isFull = isRoleFull(film, application)
  const current = deciding?.id === application.id ? deciding.decision : null
  return (
    <div className="mine-decision">
      {isFull && <p className="mine-full">This role is already filled</p>}
      <button
        type="button"
        className="site-button site-button--line"
        aria-label={`Reject ${name}`}
        aria-disabled={Boolean(deciding)}
        onClick={() => onReject(entry)}
      >
        {current === 'reject' ? 'Rejecting…' : 'Reject'}
      </button>
      {!isFull && (
        <button
          type="button"
          className="site-button"
          aria-label={`Accept ${name}`}
          aria-disabled={Boolean(deciding)}
          onClick={() => onAccept(entry)}
        >
          {current === 'accept' ? 'Accepting…' : 'Accept'}
        </button>
      )}
    </div>
  )
}
