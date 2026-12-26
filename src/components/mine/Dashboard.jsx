import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useAsyncList } from '../../hooks/useAsyncList'
import { SiteStill } from '../site/SiteStill'
import { Board } from './Board'
import { fetchOwnApplications } from './myRequests'

/** The Dashboard: the films a collaborator is in, and the roles they applied for */
export function Dashboard({ userId, say }) {
  const list = useAsyncList(useCallback(() => fetchOwnApplications(userId), [userId]))

  if (list.status === 'error') {
    return (
      <SiteStill picture="darkroom" alert title="We couldn’t load your films" text="Check your internet connection and try again.">
        <button type="button" className="site-button" onClick={() => list.reload()}>Try Again</button>
      </SiteStill>
    )
  }

  if (list.status === 'ready' && list.items.length === 0) {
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
    <div className="manage">
      <div className="manage-trail"><h1 className="manage-title">Dashboard</h1></div>
      {list.status === 'loading' ? <BoardWaiting /> : <Board list={list} say={say} />}
    </div>
  )
}

/** Grey stand-ins in the same places, while the films load */
function BoardWaiting() {
  return (
    <div className="board" role="status" aria-label="Loading your films">
      <div className="board-films" data-rows={2} aria-hidden="true">
        <div className="board-head"><h2>Films You’re In</h2></div>
        <ul className="desk-shelf">{[1, 2, 3].map((i) => <li key={i}><span className="mine-poster mine-waiting" /></li>)}</ul>
      </div>
      <div className="board-roles manage-waiting" aria-hidden="true"><h2>Roles</h2><span className="mine-waiting" /><span className="mine-waiting" /></div>
    </div>
  )
}
