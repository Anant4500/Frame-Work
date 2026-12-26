import { useCallback, useRef, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { usePageTitle } from '../../hooks/usePageTitle'
import { useScreenFit } from '../../hooks/useScreenFit'
import SiteFooter from '../site/SiteFooter'
import { SiteStill } from '../site/SiteStill'
import { Conversation } from './Conversation'
import { TeamPanel } from './TeamPanel'
import { WriteBox } from './WriteBox'
import { useTeamChat } from './useTeamChat'

/** Everything on the Team Chat page under the header */
export function TeamChat({ projectId, user }) {
  const chat = useTeamChat(projectId, user.id)
  const [showsTeam, setShowsTeam] = useState(false) // on phones, in place of the conversation
  const { status, project, members } = chat
  usePageTitle(project ? `${project.title} Team Chat | FrameWork` : 'Team Chat | FrameWork')

  if (status === 'closed') return <ChatClosed projectId={projectId} user={user} />
  if (status === 'failed') {
    return (
      <Still alert title="We couldn’t open the chat" text="Check your internet connection and try again.">
        <button type="button" className="site-button" onClick={chat.retry}>{chat.retrying ? 'Trying…' : 'Try Again'}</button>
        <Link to={`/project/${projectId}`} className="site-button site-button--line">Back to Project</Link>
      </Still>
    )
  }
  if (status === 'loading') return <ChatWaiting />

  // The creator has the chat on their own page of the project
  if (project.creator_id === user.id) return <Navigate to={`/project/${projectId}?tab=chat`} replace />

  return (
    <main className="chat-room" data-shows={showsTeam ? 'team' : 'talk'}>
      <Film project={project} people={members.length}>
        <button type="button" className="chat-switch site-underlined" onClick={() => setShowsTeam(!showsTeam)}>
          {showsTeam ? 'See chat' : 'See team'}
        </button>
      </Film>
      <TeamPanel members={members} />
      <section className="chat-talk" aria-label="Conversation">
        {chat.lost && (
          <p className="chat-lost" role="alert">
            <span>The chat lost its connection.</span>
            <button type="button" className="site-underlined" onClick={chat.retry}>{chat.retrying ? 'Trying…' : 'Try again'}</button>
          </p>
        )}
        {chat.messages.length + chat.outbox.length > 0 ? (
          <Conversation chat={chat} userId={user.id} />
        ) : (
          <div className="chat-quiet">
            <h2>No messages yet</h2>
            <p>{members.length > 1 ? 'Say hello to your team.' : 'What you write here will be waiting for your team.'}</p>
          </div>
        )}
        <WriteBox name={`${projectId}:${user.id}`} onSend={chat.send} />
      </section>
    </main>
  )
}

/** Only the creator and the people they accepted may read the chat of a film */
export function ChatClosed({ projectId, user }) {
  return (
    <Still title="This chat is only for the team" text="Only the project’s creator and the people they accepted can read it.">
      {projectId && <Link to={`/project/${projectId}`} className="site-button">View Project</Link>}
      <Link to="/my-projects" className={projectId ? 'site-button site-button--line' : 'site-button'}>
        {user.role === 'creator' ? 'Go to My Projects' : 'Go to Dashboard'}
      </Link>
    </Still>
  )
}

function Still(props) {
  return (
    <>
      <main><SiteStill picture="darkroom" {...props} /></main>
      <SiteFooter />
    </>
  )
}

const FITS = [1, .9, .8, .7, .6, .5]

/** Long titles are set smaller, down to where they are still easy to read. The CSS cuts what is even longer. */
function fitTitle(film) {
  const title = film.querySelector('h1')
  const poster = film.querySelector('.chat-poster')
  title.style.overflowWrap = 'normal' // to notice a word that is too long for its line
  for (const fit of FITS) {
    film.style.setProperty('--fit', String(fit))
    const isWhole = title.scrollWidth <= title.clientWidth && title.scrollHeight <= title.clientHeight + 3
    if (isWhole && title.parentElement.offsetHeight <= poster.offsetHeight) return
  }
  title.style.overflowWrap = ''
}

/** Which film it is, in the colours of its poster */
function Film({ project, people, children }) {
  const [failedPoster, setFailedPoster] = useState(null) // the address of a poster that could not be loaded
  const filmRef = useRef(null)
  const poster = project.poster_url === failedPoster ? null : project.poster_url
  const fit = useCallback(() => fitTitle(filmRef.current), [])
  useScreenFit(filmRef, fit, project.title)

  return (
    <>
      <div className="chat-wash" aria-hidden="true">{poster && <img src={poster} alt="" />}</div>
      <header className="chat-film" ref={filmRef}>
        <Link to={`/project/${project.id}`} className="chat-back">
          <svg viewBox="0 0 9 14" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M7.5 1L1.5 7l6 6" /></svg>
          <span>Back to project</span>
        </Link>
        <span className="chat-poster">
          {poster && <img src={poster} alt="" onError={() => setFailedPoster(project.poster_url)} />}
        </span>
        <div className="chat-title">
          <h1>{project.title}</h1>
          <p>{people === 1 ? '1 person' : `${people} people`}</p>
        </div>
        {children}
      </header>
    </>
  )
}

function ChatWaiting() {
  return (
    <main className="chat-room" data-shows="talk">
      <div className="chat-wash" aria-hidden="true" />
      <div className="chat-film" aria-hidden="true">
        <span className="chat-poster mine-waiting" />
        <div className="chat-title"><span className="chat-waiting mine-waiting" /></div>
      </div>
      <div className="chat-team" aria-hidden="true">
        {[1, 2, 3].map((i) => <span key={i} className="chat-waiting mine-waiting" />)}
      </div>
      <section className="chat-talk"><div className="chat-quiet" role="status"><p>Opening the chat…</p></div></section>
    </main>
  )
}
