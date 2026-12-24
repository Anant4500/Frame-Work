import { useRef, useState } from 'react'
import { EVERY_SKILL, findSkills, mostSkills, skillGroups } from './skillList'
import './skills.css'

export const Plus = () => <svg viewBox="0 0 22 22" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M11 3V19M3 11H19" /></svg>
const Tick = () => <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d="M3 10.5l5 5L17 5" /></svg>
const Down = () => <svg viewBox="0 0 13 9" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M1 1.5l5.5 5.5 5.5-5.5" /></svg>

/**
 * Every skill there is, to search and to pick from
 * @param first - gets the skills that are picked, and returns the ones that stand before all others in the list
 * @param problem - what has to be put right, if anything
 */
export function SkillPicker({ role, skills, first, problem, onChange }) {
  const most = mostSkills(role)
  const [search, setSearch] = useState('')
  const [group, setGroup] = useState(EVERY_SKILL)
  const [top, setTop] = useState(() => first(skills))
  const listRef = useRef(null)
  const groups = skillGroups(role)
  const found = findSkills({ role, first: top, group, search })
  const half = Math.ceil(findSkills({ role, first: top, group: EVERY_SKILL, search: '' }).length / 2)
  const isFull = skills.length >= most

  /** Only now, because nothing may move while somebody is picking. What was on top before stays there. */
  const show = (part) => {
    listRef.current?.scrollTo(0, 0)
    setTop((current) => [...new Set([...first(skills), ...current])])
    part()
  }

  const toggle = (skill) => {
    if (skills.includes(skill)) onChange(skills.filter((one) => one !== skill))
    else if (!isFull) onChange([...skills, skill])
  }

  const note = found.length === 0
    ? `We have no skill called “${search.trim()}”.`
    : problem || (isFull && `That’s ${most}, the most you can have. Take one away to add another.`)

  return (
    <>
      <div className="skill-look">
        <input
          type="search"
          id="find-skill"
          aria-label="Search every skill"
          placeholder="Search every skill"
          autoComplete="off"
          value={search}
          onChange={(e) => show(() => setSearch(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.preventDefault() // it would send the form that the list may stand in
            // The first Escape only empties the search
            if (e.key !== 'Escape' || !search) return
            e.preventDefault()
            show(() => setSearch(''))
          }}
        />
        {groups.length > 0 && (
          <span className="skill-group">
            <select
              aria-label="Kind of work"
              value={group}
              onChange={(e) => show(() => {
                setGroup(e.target.value)
                setSearch('')
              })}
            >
              <option value={EVERY_SKILL}>All skills</option>
              {groups.map((name) => <option key={name}>{name}</option>)}
            </select>
            <Down />
          </span>
        )}
      </div>
      <p className="skill-note" role="status" data-wrong={(problem && found.length > 0) || undefined}>{note}</p>
      {found.length === 0 ? <div className="skill-none" style={{ '--half': half }} /> : (
        // --half: how many rows all skills would take, for a page that wants the list to keep its height
        <ul className="skill-list skill-list--all" ref={listRef} style={{ '--half': half }}>
          {found.map((skill) => {
            const isMine = skills.includes(skill)
            return (
              <li key={skill}>
                <button
                  type="button"
                  className="skill-row"
                  aria-pressed={isMine}
                  aria-disabled={(isFull && !isMine) || undefined}
                  onClick={() => toggle(skill)}
                >
                  <span>{skill}</span>
                  {isMine ? <Tick /> : <Plus />}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
