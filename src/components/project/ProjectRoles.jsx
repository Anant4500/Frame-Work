import { useEffect, useRef, useState } from 'react'
import { roleRow, rolesSummary } from './projectPage'
import { RolePlaces } from './RolePlaces'
import { withdrawApplication } from './withdrawApplication'

/** Roles Needed: one row per role, with whatever this visitor can do about it */
export function ProjectRoles({ project, userId, applicationsError, retrying, onRetry, onApply, onWithdrawFinished }) {
  const rows = project.rawRoles.map((role) => roleRow(role, project, userId, applicationsError))
  const layout = rows.length > 4 ? 'columns' : rows.length === 4 ? 'four' : undefined

  return (
    <section className="project-roles" id="roles" aria-labelledby="roles-title">
      <div className="project-bar">
        <h2 id="roles-title" className="project-heading" tabIndex={-1}>Roles Needed</h2>
        <p>{rolesSummary(project, applicationsError)}</p>
      </div>
      {rows.length === 0 ? (
        <p className="project-noroles">No roles are currently open for this project.</p>
      ) : (
        <ul className="project-rows" data-layout={layout}>
          {rows.map((row) => (
            <RoleRow
              key={row.id}
              row={row}
              retrying={retrying}
              onRetry={onRetry}
              onApply={onApply}
              onWithdrawFinished={onWithdrawFinished}
            />
          ))}
        </ul>
      )}
    </section>
  )
}

function RoleRow({ row, retrying, onRetry, onApply, onWithdrawFinished }) {
  const [asking, setAsking] = useState(false)
  const [withdrawing, setWithdrawing] = useState(false)
  const withdrawRef = useRef(null)
  const keptRef = useRef(false)
  const confirming = asking && row.action === 'withdraw'

  // "Keep it", or a withdrawal that did not work, gives the keyboard back to the Withdraw button it came from
  useEffect(() => {
    if (!asking && keptRef.current) withdrawRef.current?.focus()
    keptRef.current = false
  }, [asking])

  const keep = () => {
    if (withdrawing) return
    keptRef.current = true
    setAsking(false)
  }

  const withdraw = async () => {
    if (withdrawing) return
    setWithdrawing(true)
    const result = await withdrawApplication(row.applicationId)
    await onWithdrawFinished(result, row.id)
    keptRef.current = !result.ok
    setWithdrawing(false)
    setAsking(false)
  }

  const className = ['project-row', row.faded && 'is-faded', confirming && 'is-asking'].filter(Boolean).join(' ')
  const questionId = `withdraw-question-${row.id}`

  return (
    <li className={className} id={`role-${row.id}`} tabIndex={-1}>
      <h3>{row.name}</h3>
      {confirming ? (
        <>
          <p className="project-row-facts" id={questionId}>
            Withdraw this application? You won’t be able to apply for this role again.
          </p>
          <div className="project-row-end" onKeyDown={(e) => e.key === 'Escape' && keep()}>
            <button
              type="button"
              className="site-button site-button--line"
              autoFocus
              aria-describedby={questionId}
              aria-disabled={withdrawing}
              onClick={keep}
            >
              Keep it
            </button>
            <button type="button" className="site-button" aria-disabled={withdrawing} onClick={withdraw}>
              {withdrawing ? 'Withdrawing…' : 'Yes, withdraw'}
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="project-row-facts">
            {row.level && <span>{row.level}</span>}
            <RolePlaces needed={row.needed} filled={row.filled} unknown="Availability unavailable" />
          </div>
          <div className="project-row-end">
            {row.note && <span className={row.highlight ? 'project-row-note is-mine' : 'project-row-note'}>{row.note}</span>}
            {row.action === 'apply' && (
              <button type="button" className="site-button" aria-label={`Apply as ${row.name}`} onClick={() => onApply(row)}>
                Apply
              </button>
            )}
            {row.action === 'withdraw' && (
              <button
                type="button"
                className="site-button site-button--line"
                aria-label={`Withdraw application for ${row.name}`}
                onClick={() => setAsking(true)}
                ref={withdrawRef}
              >
                Withdraw
              </button>
            )}
            {row.action === 'retry' && (
              <button
                type="button"
                className="site-button site-button--line"
                aria-label={`Retry loading ${row.name}`}
                aria-disabled={retrying}
                onClick={() => !retrying && onRetry()}
              >
                {retrying ? 'Retrying…' : 'Retry'}
              </button>
            )}
          </div>
        </>
      )}
    </li>
  )
}
