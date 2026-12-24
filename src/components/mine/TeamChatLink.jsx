import { Link } from 'react-router-dom'

/** To the team chat of a film you joined */
export function TeamChatLink({ film, className }) {
  return (
    <Link
      to={`/project/${film.id}/team-chat`}
      className={className}
      aria-label={`Team Chat of ${film.title}`}
    >
      Team Chat
    </Link>
  )
}
