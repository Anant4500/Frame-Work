import { useEffect, useMemo, useRef, useState } from 'react'
import { useRoom } from '../../hooks/useRoom'
import { changeRole, LEVELS, removeRole } from '../project/creator/editDraft'
import { RoleDialog } from '../project/creator/RoleDialog'
import { addNewRole, departmentOf, findRoles, suggestRoles } from './filmDraft'

const FEW_ROLES = 5
const LONG_NAME = 24
const DOUBLE_CLICK = 400 // milliseconds

/** Who is needed, and roles to add */
export function RolesScreen({ film, problem, banner, onChange }) {
  const [news, setNews] = useState('') // for people who can't see the list change
  const listRef = useRef(null)
  const lastAdded = useRef(0)
  const { roles } = film

  // The newest role is at the end; show it when the list is longer than the screen
  const count = useRef(roles.length)
  useEffect(() => {
    if (roles.length > count.current) listRef.current.scrollTop = listRef.current.scrollHeight
    count.current = roles.length
  }, [roles.length])

  /** @returns whether it was added */
  const add = (name) => {
    // The next suggestion moves up under the pointer, and the second half of a double click would add that too
    if (Date.now() - lastAdded.current < DOUBLE_CLICK) return false
    lastAdded.current = Date.now()
    onChange((current) => addNewRole(current, name))
    setNews(`${name} added.`)
    return true
  }

  const remove = (index) => {
    onChange((current) => removeRole(current, index))
    setNews(`${roles[index].name} removed.`)
    // The button that was pressed is about to go away
    const neighbour = listRef.current.children[index + 1] || listRef.current.children[index - 1]
    const next = neighbour?.querySelector('.film-remove') || document.getElementById('film-every-role')
    next.focus({ preventScroll: true })
  }

  const change = (index, part) => onChange((current) => changeRole(current, index, part))

  return (
    <div className="film-screen film-halves">
      <section className="film-roles" aria-labelledby="film-roles-title">
        {banner && <p className="film-banner" role="alert">{banner}</p>}
        <h2 id="film-roles-title">Who do you need?</h2>
        {roles.length === 0 && (
          <div className="film-norole" data-wrong={Boolean(problem) || undefined}>
            <strong aria-hidden="true">your first role</strong>
            <p id="film-roles-note">{problem || 'Pick it from the list, or search every role. Your film needs at least one.'}</p>
          </div>
        )}
        <ul ref={listRef} data-many={roles.length > FEW_ROLES || undefined}>
          {roles.map((role, i) => (
            <li key={role.name}>
              <div>
                <h3 data-long={role.name.length > LONG_NAME || undefined}>{role.name}</h3>
                <span className="film-level">
                  <select
                    aria-label={`Experience for ${role.name}`}
                    value={role.level}
                    onChange={(e) => change(i, { level: e.target.value })}
                  >
                    {LEVELS.map((level) => <option key={level}>{level}</option>)}
                  </select>
                  <span aria-hidden="true">
                    {role.level}
                    <svg viewBox="0 0 13 9" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 1.5l5.5 5.500 5.500-5.500" /></svg>
                  </span>
                </span>
              </div>
              <div className="film-places" role="group" aria-label={`People needed as ${role.name}`}>
                <button
                  type="button"
                  aria-label={`Fewer people as ${role.name}`}
                  disabled={role.needed <= 1}
                  onClick={() => change(i, { needed: role.needed - 1 })}
                >
                  <svg viewBox="0 0 16 16" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M1 8H15" /></svg>
                </button>
                <b aria-live="polite">{role.needed}</b>
                <button type="button" aria-label={`More people as ${role.name}`} onClick={() => change(i, { needed: role.needed + 1 })}>
                  <svg viewBox="0 0 16 16" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M8 1V15M1 8H15" /></svg>
                </button>
              </div>
              <button type="button" className="site-underlined film-remove" aria-label={`Remove ${role.name}`} onClick={() => remove(i)}>
                Remove
              </button>
            </li>
          ))}
        </ul>
        <p className="sr-only" role="status">{news}</p>
      </section>
      <RoleFinder film={film} problem={problem} onAdd={add} />
    </div>
  )
}

/** Common roles, a search through all of them, and the full list by department */
function RoleFinder({ film, problem, onAdd }) {
  const [search, setSearch] = useState('')
  const [choosing, setChoosing] = useState(false)
  const listRef = useRef(null)
  const returnTo = useRef(-1) // the suggestion that was just added; the focus goes to the one that takes its place
  const isSearching = search.trim() !== ''
  const { roles } = film
  const items = useMemo(() => (isSearching ? findRoles({ roles }, search) : suggestRoles({ roles })), [roles, isSearching, search])
  const { rows } = useRoom(listRef, items, isSearching || items.length === 0)

  useEffect(() => {
    if (returnTo.current < 0) return
    const { children } = listRef.current
    children[Math.min(returnTo.current, children.length - 1)]?.querySelector('button').focus({ preventScroll: true })
    returnTo.current = -1
  }, [roles])

  const handleKeyDown = (e) => {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
    e.preventDefault()
    const best = isSearching && items.find((item) => !item.added)
    if (best && onAdd(best.id)) setSearch('')
  }

  return (
    <section className="film-finder" aria-labelledby="film-finder-title">
      <h2 id="film-finder-title">Add a role</h2>
      <div className="film-search">
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="8.5" cy="8.5" r="6" /><path d="M13 13l5 5" /></svg>
        <input
          type="search"
          id="film-find-role"
          aria-label="Search every role"
          aria-invalid={Boolean(problem) || undefined}
          aria-describedby={problem ? 'film-roles-note' : undefined}
          placeholder="Search every role"
          autoComplete="off"
          enterKeyHint="done"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={handleKeyDown}
        />
      </div>
      <ul ref={listRef} data-searching={isSearching || undefined}>
        {items.map(({ id: name, added }, i) => (
          <li key={name} data-over={(!isSearching && i >= rows) || undefined}>
            <button
              type="button"
              disabled={added}
              onClick={() => {
                if (onAdd(name) && !isSearching) returnTo.current = i
              }}
            >
              <span>
                <strong>{name}</strong>
                <small>{departmentOf(name)}</small>
              </span>
              {added
                ? <em>Added</em>
                : <svg viewBox="0 0 22 22" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M11 3V19M3 11H19" /></svg>}
            </button>
          </li>
        ))}
      </ul>
      {isSearching && items.length === 0 && (
        <p className="film-nomatch" role="status">No role matches “{search.trim()}”. Try a shorter word.</p>
      )}
      <button type="button" id="film-every-role" className="site-underlined" onClick={() => setChoosing(true)}>See every role</button>
      {choosing && (
        <RoleDialog
          draft={film}
          onChoose={(name) => {
            onAdd(name)
            setChoosing(false)
          }}
          onClose={() => setChoosing(false)}
        />
      )}
    </section>
  )
}
