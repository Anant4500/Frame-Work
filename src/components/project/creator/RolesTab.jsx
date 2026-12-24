import { countText } from '../../explore/exploreFilters'
import { RolePlaces } from '../RolePlaces'
import { positionsText, roleRows } from './creatorPage'
import { ManageBlank } from './ManageBlank'
import { ReviewLink } from './ReviewLink'

/** Every role with its places, and a way to the people waiting for it */
export function RolesTab({ project, failed, onManage, onReview }) {
  const rows = roleRows(project, failed)
  const layout = rows.length > 4 ? 'columns' : rows.length === 4 ? 'four' : undefined

  return (
    <section className="project-roles">
      <div className="project-bar">
        <h2 id="manage-title" className="project-heading" tabIndex={-1}>Roles</h2>
        {rows.length > 0 && (
          <div className="manage-bar-end">
            <p>{positionsText(project, failed)}</p>
            <button type="button" className="site-button site-button--line" onClick={onManage}>Manage Roles</button>
          </div>
        )}
      </div>
      {rows.length === 0 ? (
        <ManageBlank title="No roles added yet.">
          <button type="button" className="site-button" onClick={onManage}>Add Roles</button>
        </ManageBlank>
      ) : (
        <ul className="project-rows" data-layout={layout}>
          {rows.map((row) => (
            <li key={row.id} className={row.isFull ? 'project-row is-full' : 'project-row'}>
              <h3>{row.name}</h3>
              <div className="project-row-facts">
                {row.level && <span>{row.level}<span className="manage-long"> Level</span></span>}
                <RolePlaces needed={row.needed} filled={row.filled} unknown="Occupancy unavailable" />
              </div>
              <div className="project-row-end">
                {row.left !== null && (
                  <span className="project-row-note">
                    {row.isFull ? 'Role Filled' : `${countText(row.left, 'position')} left`}
                  </span>
                )}
                <ReviewLink role={row.name} waiting={row.waiting} onReview={onReview} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
