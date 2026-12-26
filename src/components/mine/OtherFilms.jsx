import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { shortRole } from '../home/cardText'
import { ApplicationDialog } from './ApplicationDialog'
import { FilmPoster } from './FilmPoster'
import { formatDay, OWN_ANSWERS } from './minePage'
import { ShortList } from './ShortList'
import { TeamChatLink } from './TeamChatLink'
import { showWithdrawal, useWithdraw } from './useWithdraw'

/**
 * What a creator does on other people's films: the ones they joined, and the roles they applied for
 * @param list - all their applications, as useAsyncList returns them
 */
export function OtherFilms({ joined, applied, list, say }) {
  return (
    <div className="desk-other">
      {joined.length > 0 && (
        <section aria-labelledby="also-title">
          <h2 id="also-title">You’re also working on</h2>
          <ShortList className="desk-small" items={joined} seeAll={`See all ${joined.length}`} renderItem={(film) => <JoinedFilm film={film} />} />
        </section>
      )}
      {applied.length > 0 && <Applied applications={applied} list={list} say={say} />}
    </div>
  )
}

function JoinedFilm({ film }) {
  return (
    <>
      <FilmPoster film={film} />
      <div>
        <h3><Link to={`/project/${film.id}`}>{film.title}</Link></h3>
        <p>as <strong>{film.role}</strong></p>
        <p className="desk-links"><TeamChatLink film={film} className="site-underlined" /></p>
      </div>
    </>
  )
}

function Applied({ applications, list, say }) {
  const [reading, setReading] = useState(null)
  const titleRef = useRef(null)
  const day = reading && formatDay(reading.created_at, 'long')
  return (
    <section aria-labelledby="applied-title">
      <h2 id="applied-title" tabIndex={-1} ref={titleRef}>Roles you applied for</h2>
      <ShortList
        className="desk-small"
        items={applications}
        seeAll={`See all ${applications.length}`}
        renderItem={(application) => (
          <AppliedRole
            application={application}
            onView={setReading}
            onWithdrawn={(...result) => showWithdrawal({ list, say, titleRef }, ...result)}
          />
        )}
      />
      {reading && (
        <ApplicationDialog
          title="Your application"
          facts={day && `You applied on ${day}`}
          film={reading.film}
          by={reading.film.creatorId
            ? <Link to={`/profile/${reading.film.creatorId}`}>{reading.film.creatorName}</Link>
            : reading.film.creatorName}
          role={reading.role}
          message={reading.message}
          onClose={() => setReading(null)}
        />
      )}
    </section>
  )
}

function AppliedRole({ application, onView, onWithdrawn }) {
  const { role, status, film } = application
  const { canWithdraw, asking, withdrawing, buttonRef, ask, keep, withdraw } = useWithdraw(application, onWithdrawn)
  const questionId = `withdraw-question-${application.id}`
  return (
    <>
      <FilmPoster film={film} />
      <div>
        <h3><Link to={`/project/${film.id}`}>{film.title}</Link></h3>
        <p><strong>{shortRole(role)}</strong></p>
        {asking ? (
          <>
            <p id={questionId}>Withdraw? You won’t be able to apply for this role again.</p>
            <div className="desk-answers" onKeyDown={(e) => e.key === 'Escape' && keep()}>
              <button
                type="button"
                className="site-button site-button--line"
                autoFocus
                aria-describedby={questionId}
                aria-disabled={withdrawing}
                onClick={keep}
              >
                Keep it
              </button>
              <button type="button" className="site-button" aria-disabled={withdrawing} onClick={withdraw}>
                {withdrawing ? 'Withdrawing…' : 'Yes, withdraw'}
              </button>
            </div>
          </>
        ) : (
          <>
            <p>{OWN_ANSWERS[status] || OWN_ANSWERS.pending}</p>
            <p className="desk-links">
              <button type="button" className="site-underlined" aria-label={`View Application for ${role}`} onClick={() => onView(application)}>
                View Application
              </button>
              {canWithdraw && (
                <button type="button" className="site-underlined" aria-label={`Withdraw application for ${role}`} onClick={ask} ref={buttonRef}>
                  Withdraw
                </button>
              )}
            </p>
          </>
        )}
      </div>
    </>
  )
}

/** In place of both, when they could not be loaded */
export function OtherFilmsFailed({ onRetry }) {
  const [retrying, setRetrying] = useState(false)
  const retry = async () => {
    if (retrying) return
    setRetrying(true)
    await onRetry()
    setRetrying(false)
  }
  return (
    <div className="desk-other">
      <section aria-labelledby="also-title">
        <h2 id="also-title">You’re also working on</h2>
        <p>We couldn’t load the films you’ve joined. Check your internet connection and try again.</p>
        <p className="desk-links">
          <button type="button" className="site-underlined" aria-disabled={retrying} onClick={retry}>
            {retrying ? 'Trying…' : 'Try Again'}
          </button>
        </p>
      </section>
    </div>
  )
}
