import { useCallback, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useAsyncList } from '../../hooks/useAsyncList'
import { SiteStill } from '../site/SiteStill'
import { AlsoOn, AlsoOnFailed } from './AlsoOn'
import { AppliedRoles } from './AppliedRoles'
import { FilmShelf, FilmShelfWaiting } from './FilmShelf'
import { JoinedFilms } from './JoinedFilms'
import { joinedFilms, openApplications } from './minePage'
import { fetchFilms, fetchOwnApplications } from './myRequests'
import { People } from './People'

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

  return (
    <>
      {hasFilms ? (
        <>
          <FilmShelf films={films.items} />
          <div className="mine-screen mine-half" data-alone={(!ownFailed && joined.length === 0) || undefined}>
            <People list={films} say={say} />
            {ownFailed ? <AlsoOnFailed onRetry={() => own.reload({ quiet: true })} /> : joined.length > 0 && <AlsoOn films={joined} />}
          </div>
        </>
      ) : (
        <>
          <SiteStill
            picture="phone-booth"
            title="No films yet"
            text="Start your first film, list the roles you need, and put your crew together."
          >
            <Link to="/create-project" className="site-button">Create Your First Project</Link>
          </SiteStill>
          {joined.length > 0 && <JoinedFilms films={joined} />}
        </>
      )}
      {applied.length > 0 && <AppliedRoles applications={applied} list={own} say={say} />}
    </>
  )
}
