import { useCallback, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useAsyncList } from '../../hooks/useAsyncList'
import { SiteStill } from '../site/SiteStill'
import { AppliedRoles } from './AppliedRoles'
import { FilmShelf, FilmShelfWaiting } from './FilmShelf'
import { JoinedFilms } from './JoinedFilms'
import { joinedFilms, openApplications } from './minePage'
import { fetchFilms, fetchOwnApplications } from './myRequests'
import { OtherFilms, OtherFilmsFailed } from './OtherFilms'
import { People } from './People'
import './CreatorFilms.css'

/** My Projects: a creator's films, the people who want to join them, and what the creator does on other people's films */
export function CreatorFilms({ userId, say }) {
  const films = useAsyncList(useCallback(() => fetchFilms(userId), [userId]))
  const own = useAsyncList(useCallback(() => fetchOwnApplications(userId), [userId]))
  const joined = useMemo(() => joinedFilms(own.items), [own.items])
  const applied = useMemo(() => openApplications(own.items), [own.items])

  if (films.status === 'loading' || own.status === 'loading') return <FilmShelfWaiting />

  const hasFilms = films.items.length > 0
  const ownFailed = own.status === 'error'

  if (films.status === 'error' || (ownFailed && !hasFilms)) {
    const retry = () => {
      films.reload()
      own.reload()
    }
    return (
      <SiteStill picture="darkroom" alert title="We couldn’t load your projects" text="Check your internet connection and try again.">
        <button type="button" className="site-button" onClick={retry}>Try Again</button>
      </SiteStill>
    )
  }

  if (!hasFilms) {
    return (
      <>
        <SiteStill
          picture="phone-booth"
          title="No films yet"
          text="Start your first film, list the roles you need, and put your crew together."
        >
          <Link to="/create-project" className="site-button">Create Your First Project</Link>
        </SiteStill>
        {joined.length > 0 && <JoinedFilms films={joined} />}
        {applied.length > 0 && <AppliedRoles applications={applied} list={own} say={say} />}
      </>
    )
  }

  const hasOther = ownFailed || joined.length > 0 || applied.length > 0
  return (
    <div className="desk" data-other={hasOther || undefined}>
      <FilmShelf films={films.items} />
      <People list={films} say={say} />
      {ownFailed
        ? <OtherFilmsFailed onRetry={() => own.reload({ quiet: true })} />
        : hasOther && <OtherFilms joined={joined} applied={applied} list={own} say={say} />}
    </div>
  )
}
