import { useState } from 'react'
import { Link } from 'react-router-dom'
import { faceColour, findPeople, rolesText } from '../../chat/chatPage'
import { Conversation } from '../../chat/Conversation'
import { useTeamChat } from '../../chat/useTeamChat'
import { WriteBox } from '../../chat/WriteBox'
import { upperFirst } from '../../home/cardText'
import { PhotoOrInitial } from '../../site/PhotoOrInitial'
import { ManageBlank, ManageWaiting } from './ManageBlank'

/** From how many people on there is a field to find one of them */
const MANY_PEOPLE = 9

/** The chat of the film's team, with everybody on it beside the conversation. Use it with a key for the film. */
export function ChatRoom({ projectId, userId }) {
  const chat = useTeamChat(projectId, userId)
  const { status, members } = chat

  if (status === 'loading') return <ManageWaiting label="Opening the chat" />
  if (status !== 'open') {
    return (
      <ManageBlank title="We couldn’t open the chat." text="Check your internet connection and try again.">
        <button type="button" className="site-button site-button--line" onClick={chat.retry}>{chat.retrying ? 'Trying…' : 'Try Again'}</button>
      </ManageBlank>
    )
  }
  return (
    <div className="chat-page manage-chat">
      <Team members={members} />
      <section className="chat-talk" aria-label="Conversation">
        {chat.lost && (
          <p className="chat-lost" role="alert">
            <span>The chat lost its connection.</span>
            <button type="button" className="site-underlined" onClick={chat.retry}>{chat.retrying ? 'Trying…' : 'Try again'}</button>
          </p>
        )}
        {chat.messages.length + chat.outbox.length > 0 ? (
          <Conversation chat={chat} userId={userId} />
        ) : (
          <div className="chat-quiet">
            <h2>No messages yet</h2>
            <p>{members.length > 1 ? 'Say hello to your team.' : 'What you write here will be waiting for your team.'}</p>
          </div>
        )}
        <WriteBox name={`${projectId}:${userId}`} onSend={chat.send} />
      </section>
    </div>
  )
}

function Team({ members }) {
  const [search, setSearch] = useState('')
  const found = findPeople(members, search)
  return (
    <section className="manage-team" aria-labelledby="team-title">
      <div className="manage-head">
        <h2 id="team-title">Team</h2>
        <p>{members.length === 1 ? '1 person' : `${members.length} people`}</p>
      </div>
      {members.length >= MANY_PEOPLE && (
        <input
          type="search"
          aria-label="Find someone"
          placeholder="Find someone"
          autoComplete="off"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      )}
      <ul>
        {found.map((member) => <Member key={member.id} member={member} colour={faceColour(members.indexOf(member))} />)}
        {found.length === 0 && <li className="manage-nobody" role="status">Nobody on the team matches that.</li>}
        {members.length === 1 && <li className="manage-nobody">People you accept will show up here.</li>}
      </ul>
    </section>
  )
}

function Member({ member, colour }) {
  const name = upperFirst(member.name)
  const [first, ...rest] = name.split(/\s+/)
  return (
    <li>
      <Link to={`/profile/${member.id}`}>
        <span className="desk-face" style={{ background: colour }} aria-hidden="true"><PhotoOrInitial src={member.avatar} name={name} /></span>
        <span>
          {/* On a phone there is only room for the first name */}
          <strong>{first}<span className="manage-long"> {rest.join(' ')}</span></strong>
          <span>{rolesText(member)}</span>
        </span>
      </Link>
    </li>
  )
}
