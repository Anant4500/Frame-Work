import { Link } from 'react-router-dom'
import { ApplicationDialog } from './ApplicationDialog'
import { formatDay } from './minePage'

/** One of your own applications, in a window */
export function OwnApplicationDialog({ application, onClose }) {
  const { film, role, message } = application
  const day = formatDay(application.created_at, 'long')
  return (
    <ApplicationDialog
      title="Your application"
      facts={day && `You applied on ${day}`}
      film={film}
      by={film.creatorId ? <Link to={`/profile/${film.creatorId}`}>{film.creatorName}</Link> : film.creatorName}
      role={role}
      message={message}
      onClose={onClose}
    />
  )
}
