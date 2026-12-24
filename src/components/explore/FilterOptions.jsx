/** Checkbox lists shared by the laptop menus and the full-page filters */

function Option({ name, checked, onChange }) {
  return (
    <label className="explore-option">
      <input type="checkbox" checked={checked} onChange={onChange} />
      {name}
    </label>
  )
}

export function OptionList({ names, picked, onToggle }) {
  return names.map((name) => (
    <Option key={name} name={name} checked={picked.includes(name)} onChange={() => onToggle(name)} />
  ))
}

/** Status has "All" first, ticked while no status is picked */
export function StatusOptions({ names, picked, onToggle, onAll }) {
  return (
    <>
      <Option name="All" checked={picked.length === 0} onChange={onAll} />
      <OptionList names={names} picked={picked} onToggle={onToggle} />
    </>
  )
}

/** Roles, grouped by department, with a search box on top */
export function RoleOptions({ groups, anyRoles, query, onQuery, picked, onToggle }) {
  return (
    <>
      <input
        className="explore-role-search"
        type="text"
        aria-label="Search available roles"
        placeholder="Filter roles..."
        value={query}
        onChange={(e) => onQuery(e.target.value)}
      />
      {!anyRoles && <p className="explore-dim explore-roles-none">No open roles found</p>}
      {anyRoles && groups.length === 0 && <p className="explore-dim explore-roles-none">No roles match “{query.trim()}”</p>}
      <div className="explore-role-groups">
        {groups.map((group) => (
          <div key={group.name} className="explore-role-group" role="group" aria-label={group.name}>
            <h3 aria-hidden="true">{group.name}</h3>
            <OptionList names={group.roles} picked={picked} onToggle={onToggle} />
          </div>
        ))}
      </div>
    </>
  )
}

export function Chevron({ size = 12 }) {
  return (
    <svg aria-hidden="true" width={size} height={Math.round((size * 8) / 12)} viewBox="0 0 12 8" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M1 1l5 5 5-5" />
    </svg>
  )
}

/** The gold count of picked values on a menu button */
export function PickedCount({ n }) {
  if (!n) return null
  return (
    <span className="explore-n">
      {n}
      <span className="sr-only"> selected</span>
    </span>
  )
}
