import { useState } from 'react'
import { FILM_ROLE_CATEGORIES, filterRolesCatalog } from '../../../data/filmRoles'
import { SiteDialog } from '../../site/SiteDialog'
import { hasRole } from './editDraft'
import './RoleDialog.css'

/** Every film role by department, with a search. Choosing one adds it. */
export function RoleDialog({ draft, onChoose, onClose }) {
  const [search, setSearch] = useState('')
  const departments = filterRolesCatalog(FILM_ROLE_CATEGORIES, search)

  return (
    <SiteDialog labelledBy="roles-title" onClose={onClose}>
      <div className="site-dialog-box manage-catalog">
        <button type="button" className="site-dialog-close" aria-label="Close role window" onClick={onClose}>×</button>
        <h2 id="roles-title">Add a role</h2>
        <input
          type="search"
          data-focus-first
          aria-label="Search every role"
          placeholder="Search a role or a department"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
        />
        <div className="manage-departments">
          {departments.map(({ category, roles }) => (
            <section key={category}>
              <h3>{category}</h3>
              <ul>
                {roles.map(({ name }) => {
                  const added = hasRole(draft, name)
                  return (
                    <li key={name}>
                      <button type="button" disabled={added} onClick={() => onChoose(name)}>
                        <span>{name}</span>
                        <em>{added ? 'Added' : 'Add'}</em>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
          {departments.length === 0 && <p role="status">No role matches “{search.trim()}”. Try a shorter word.</p>}
        </div>
      </div>
    </SiteDialog>
  )
}
