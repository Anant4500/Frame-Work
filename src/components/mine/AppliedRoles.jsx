import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { shortRole } from '../home/cardText'
import { FilmPoster } from './FilmPoster'
import { MessageDialog } from './MessageDialog'
import { formatDay, OWN_ANSWERS } from './minePage'
import { ShortList } from './ShortList'
import { showWithdrawal, useWithdraw } from './useWithdraw'

/**
 * The roles this person applied for on other people's films, except where they were accepted
 * @param applications - the ones to show, in order
 * @param list - all of them, as useAsyncList returns them
 */
export function AppliedRoles({ applications, list, say }) {
  const [reading, setReading] = useState(null)
  const titleRef = useRef(null)

  return (
    <section className="mine-screen mine-applied" aria-labelledby="applied-title">
      <div className="mine-applied-head">
        <h2 id="applied-title" className="mine-heading" tabIndex={-1} ref={titleRef}>Roles you applied for</h2>
        <Link to="/explore" className="site-button site-button--line">Explore Projects</Link>
      </div>
      <ShortList
        className="mine-asks"
        items={applications}
        seeAll={`See all ${applications.length}`}
        renderItem={(application) => (
          <AppliedRole
            application={application}
            onRead={setReading}
            onWithdrawn={(...result) => showWithdrawal({ list, say, titleRef }, ...result)}
          />
        )}
      />
      {reading && (
        <MessageDialog
          title={reading.role}
          from={[
            `${reading.film.title}, by ${reading.film.creatorName}`,
            formatDay(reading.created_at) && `You applied on ${formatDay(reading.created_at, 'long')}`,
          ].filter(Boolean)}
          message={reading.message}
          onClose={() => setReading(null)}
        />
      )}
    </section>
  )
}

function AppliedRole({ application, onRead, onWithdrawn }) {
  const { role, status, message, film } = application
  const { canWithdraw, asking, withdrawing, buttonRef, ask, keep, withdraw } = useWithdraw(application, onWithdrawn)
  const day = formatDay(application.created_at)
  const questionId = `withdraw-question-${application.id}`

  return (
    <div className="mine-ask" data-asking={asking || undefined}>
      <FilmPoster film={film} />
      <div className="mine-ask-role">
        <h3>{shortRole(role)}</h3>
        <p>
          <Link to={`/project/${film.id}`}>{film.title}</Link>, by{' '}
          {film.creatorId ? <Link to={`/profile/${film.creatorId}`}>{film.creatorName}</Link> : film.creatorName}
        </p>
      </div>
      {asking ? (
        <>
          <p className="mine-ask-question" id={questionId}>
            Withdraw this application? You won’t be able to apply for this role again.
          </p>
          <div className="mine-ask-answers" onKeyDown={(e) => e.key === 'Escape' && keep()}>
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
          <p className="mine-answer" data-status={status}>
            {OWN_ANSWERS[status] || OWN_ANSWERS.pending}
            {day && <span className="mine-short">, {day}</span>}
          </p>
          <p className="mine-links mine-ask-more">
            {day && <span className="mine-dim mine-long">Applied {day}</span>}
            {message && (
              <button type="button" className="site-underlined" aria-label={`Your Message for ${role}`} onClick={() => onRead(application)}>
                Your Message
              </button>
            )}
          </p>
          {canWithdraw && (
            <button
              type="button"
              className="site-button site-button--line mine-withdraw"
              aria-label={`Withdraw application for ${role}`}
              onClick={ask}
              ref={buttonRef}
            >
              Withdraw
            </button>
          )}
        </>
      )}
    </div>
  )
}
