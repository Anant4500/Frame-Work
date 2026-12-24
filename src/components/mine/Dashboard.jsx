import { useCallback, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useAsyncList } from '../../hooks/useAsyncList'
import { SiteStill } from '../site/SiteStill'
import { AppliedRoles } from './AppliedRoles'
import { JoinedFilms, JoinedFilmsWaiting } from './JoinedFilms'
import { joinedFilms, openApplications } from './minePage'
import { fetchOwnApplications } from './myRequests'

/** The Dashboard: the films a collaborator is on, and the roles they applied for */
export function Dashboard({ userId, say }) {
  const list = useAsyncList(useCallback(() => fetchOwnApplications(userId), [userId]))
  const joined = useMemo(() => joinedFilms(list.items), [list.items])
  const applied = useMemo(() => openApplications(list.items), [list.items])

  if (list.status === 'loading') return <JoinedFilmsWaiting />

  if (list.status === 'error') {
    return (
      <SiteStill picture="darkroom" alert title="We couldn’t load your films" text="Check your internet connection and try again.">
        <button type="button" className="site-button" onClick={() => list.reload()}>Try Again</button>
      </SiteStill>
    )
  }

  if (list.items.length === 0) {
    return (
      <SiteStill
        picture="phone-booth"
        title="No roles yet"
        text="Find a film that needs you. The films you join and the roles you apply for will show up here."
      >
        <Link to="/explore" className="site-button">Explore Projects</Link>
      </SiteStill>
    )
  }

  return (
    <>
      <h1 className="sr-only">Dashboard</h1>
      {joined.length > 0 && <JoinedFilms films={joined} />}
      {applied.length > 0 && <AppliedRoles applications={applied} list={list} say={say} />}
    </>
  )
}
