import { shortRole } from '../../home/cardText'
import { positionsText, roleRows } from './creatorPage'
import { ManageBlank } from '../ManageBlank'

/**
 * Every role with how many of its places are filled
 * @param onManage - opens Edit at the roles
 * @param onReview - shows the people who are waiting for a role
 */
export function Roles({ project, failed, onManage, onReview }) {
  const rows = roleRows(project, failed)
  return (
    <section className="manage-roles" aria-labelledby="roles-title">
      <div className="manage-head"><h2 id="roles-title">Roles</h2></div>
      {rows.length === 0 ? (
        <ManageBlank title="No roles added yet." text="List the roles you need, so that people can apply.">
          <button type="button" className="site-button site-button--line" onClick={onManage}>Add Roles</button>
        </ManageBlank>
      ) : (
        <>
          <div className="manage-bar">
            <p>{positionsText(project, failed)}</p>
            <button type="button" className="site-button site-button--line" onClick={onManage}>Manage Roles</button>
          </div>
          <ul className="manage-rolelist">
            {rows.map((row) => <Role key={row.id} row={row} onReview={onReview} />)}
          </ul>
        </>
      )}
    </section>
  )
}

function Role({ row, onReview }) {
  const { name, level, needed, filled, waiting } = row
  return (
    <li>
      <div>
        <h3>{shortRole(name)}</h3>
        <p>
          {level && `${level} level`}
          {level && waiting > 0 && ', '}
          {waiting > 0 && (
            <button type="button" className="manage-waiters" aria-label={`${waiting} waiting for ${name}, show them`} onClick={() => onReview(name)}>
              {waiting} waiting
            </button>
          )}
        </p>
      </div>
      <div className="manage-filled">
        {filled === null ? 'Occupancy unavailable' : (
          <>
            {filled} of {needed} filled
            <span aria-hidden="true"><i style={{ width: `${Math.min(100, (filled / needed) * 100)}%` }} /></span>
          </>
        )}
      </div>
    </li>
  )
}
