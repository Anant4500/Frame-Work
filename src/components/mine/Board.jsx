import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { shortRole } from '../home/cardText'
import { FilmPoster } from './FilmPoster'
import { formatDay, joinedFilms, ROLE_TABS } from './minePage'
import { OwnApplicationDialog } from './OwnApplicationDialog'
import { TeamChatLink } from './TeamChatLink'
import { showWithdrawal, useWithdraw } from './useWithdraw'
import './CreatorFilms.css' // its posters are the same
import './Board.css'

/** So many films stand on the first screen, in two rows */
const FIRST_FILMS = 6

/**
 * Your work on other people's films: the ones you are in, and beside them every role you applied for
 * @param list - your applications, as useAsyncList returns them
 */
export function Board({ list, say }) {
  return (
    <div className="board">
      <Films films={joinedFilms(list.items)} />
      <OwnRoles list={list} say={say} />
    </div>
  )
}

function Films({ films }) {
  const [open, setOpen] = useState(false)
  return (
    <section className="board-films" aria-labelledby="films-title" data-rows={films.length > 3 ? 2 : 1}>
      <div className="board-head">
        <h2 id="films-title">Films You’re In</h2>
        {films.length > FIRST_FILMS && (
          <button type="button" className="site-underlined" aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? 'Show fewer' : `See all ${films.length}`}
          </button>
        )}
      </div>
      {films.length === 0 ? (
        <div className="board-none">
          <p>Once a creator accepts you, the film will show up here.</p>
          <Link to="/explore" className="site-button site-button--line">Explore Projects</Link>
        </div>
      ) : (
        <ul className="desk-shelf">
          {films.map((film, i) => (
            <li key={film.id} data-over={(!open && i >= FIRST_FILMS) || undefined}>
              <h3 title={film.title}><Link to={`/project/${film.id}`} state={{ own: true }}>{film.title}</Link></h3>
              <div className="desk-poster">
                <FilmPoster film={film} eager={i < FIRST_FILMS} />
                <p className="desk-strip"><TeamChatLink film={film} /></p>
              </div>
              <p className="board-role" title={film.role}>{film.role}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function OwnRoles({ list, say }) {
  const [tab, setTab] = useState('pending')
  const [viewing, setViewing] = useState(null)
  const titleRef = useRef(null)
  const withStatus = (status) => list.items.filter((a) => a.status === status)
  const shown = withStatus(tab).sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')))
  return (
    <section className="board-roles" aria-labelledby="roles-title">
      <h2 id="roles-title" tabIndex={-1} ref={titleRef}>Roles</h2>
      <div className="manage-pick" role="group" aria-label="Show your roles by answer">
        {ROLE_TABS.map(({ status, name }) => (
          <button key={status} type="button" aria-pressed={tab === status} onClick={() => setTab(status)}>
            {name} {withStatus(status).length}
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <p className="board-none">{ROLE_TABS.find(({ status }) => status === tab).none}</p>
      ) : (
        <ul>
          {shown.map((application) => (
            <OwnRole
              key={application.id}
              application={application}
              onView={setViewing}
              onWithdrawn={(...result) => showWithdrawal({ list, say, titleRef }, ...result)}
            />
          ))}
        </ul>
      )}
      {viewing && <OwnApplicationDialog application={viewing} onClose={() => setViewing(null)} />}
    </section>
  )
}

function OwnRole({ application, onView, onWithdrawn }) {
  const { role, film } = application
  const { canWithdraw, asking, withdrawing, buttonRef, ask, keep, withdraw } = useWithdraw(application, onWithdrawn)
  const day = formatDay(application.created_at)
  const questionId = `withdraw-question-${application.id}`
  return (
    <li>
      <FilmPoster film={film} />
      <div>
        <h3><Link to={`/project/${film.id}`}>{film.title}</Link> <span>– {shortRole(role)}</span></h3>
        {asking
          ? <p id={questionId}>Withdraw? You won’t be able to apply for this role again.</p>
          : day && <p>Applied on {day}</p>}
      </div>
      {asking ? (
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
      ) : (
        <p className="desk-links">
          <button type="button" className="site-underlined" aria-label={`View Application for ${role}, ${film.title}`} onClick={() => onView(application)}>
            View Application
          </button>
          {canWithdraw && (
            <button type="button" className="site-underlined" aria-label={`Withdraw application for ${role}, ${film.title}`} onClick={ask} ref={buttonRef}>
              Withdraw
            </button>
          )}
        </p>
      )}
    </li>
  )
}
