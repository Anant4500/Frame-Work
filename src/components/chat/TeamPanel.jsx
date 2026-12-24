import { useState } from 'react'
import { Link } from 'react-router-dom'
import { upperFirst } from '../home/cardText'
import { PhotoOrInitial } from '../site/PhotoOrInitial'
import { faceColour, findPeople, rolesText } from './chatPage'

/** Everybody on the film, with a field to find one of them */
export function TeamPanel({ members, isCreator }) {
  const [search, setSearch] = useState('')
  const found = findPeople(members, search)

  return (
    <section className="chat-team" aria-label="Team">
      <div className="chat-find">
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="8.5" cy="8.5" r="6" /><path d="M13 13l5 5" /></svg>
        <input
          type="search"
          aria-label="Find someone"
          placeholder="Find someone"
          autoComplete="off"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <ul className="chat-crew">
        {found.map((member) => (
          <li key={member.id}>
            <Link to={`/profile/${member.id}`}>
              <span className="chat-face" style={{ background: faceColour(members.indexOf(member)) }} aria-hidden="true">
                <PhotoOrInitial src={member.avatar} name={upperFirst(member.name)} />
              </span>
              <span>
                <strong>{upperFirst(member.name)}</strong>
                <span>{rolesText(member)}</span>
              </span>
            </Link>
          </li>
        ))}
        {found.length === 0 && <li className="chat-nobody" role="status">Nobody on the team matches that.</li>}
        {members.length === 1 && isCreator && <li className="chat-nobody">People you accept will show up here.</li>}
      </ul>
    </section>
  )
}
