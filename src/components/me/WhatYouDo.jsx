import { useEffect, useRef } from 'react'
import { mostSkills, unknownSkills } from '../skills/skillList'
import { Plus, SkillPicker } from '../skills/SkillPicker'

const Cross = () => <svg viewBox="0 0 16 16" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M2 2l12 12M14 2L2 14" /></svg>

/**
 * Your skills, and in their place the list to pick them from
 * @param picking - whether that list is open
 */
export function WhatYouDo({ role, skills, picking, onPicking, onChange }) {
  const most = mostSkills(role)
  const addRef = useRef(null)
  const listRef = useRef(null)
  const wasPicking = useRef(false)

  useEffect(() => {
    if (wasPicking.current && !picking && document.activeElement === document.body) {
      const control = addRef.current || listRef.current.querySelector('button')
      control.focus({ preventScroll: true })
    }
    if (picking && !wasPicking.current) {
      // On a phone the keyboard would cover the list
      const canType = window.matchMedia('(pointer: fine)').matches
      document.getElementById(canType ? 'find-skill' : 'me-skills-title').focus({ preventScroll: true })
    }
    wasPicking.current = picking
  }, [picking])

  const remove = (skill) => {
    // The button that is pressed goes away, so the next one gets the keyboard, or the one that adds a skill
    const buttons = [...listRef.current.querySelectorAll('button')]
    const next = buttons[buttons.indexOf(document.activeElement) + 1]
    onChange(skills.filter((one) => one !== skill))
    if (next) next.focus({ preventScroll: true })
    else document.getElementById('me-skills-title').focus({ preventScroll: true })
  }

  return (
    <section
      className="me-skills"
      aria-labelledby="me-skills-title"
      onKeyDown={(e) => {
        if (picking && e.key === 'Escape' && !e.defaultPrevented) onPicking(false)
      }}
    >
      <div className="me-label">
        <h2 id="me-skills-title" tabIndex={-1}>What you do</h2>
        <span>{skills.length} of {most}</span>
        {picking && <button type="button" className="site-underlined" onClick={() => onPicking(false)}>Done</button>}
      </div>
      {picking ? (
        <SkillPicker role={role} skills={skills} first={(mine) => unknownSkills(role, mine)} onChange={onChange} />
      ) : (
        <ul className="skill-list me-skill-list" ref={listRef} style={{ '--rows': Math.ceil(Math.min(skills.length + 1, most) / 2) }}>
          {skills.map((skill) => (
            <li key={skill}>
              <span>{skill}</span>
              <button type="button" className="me-remove-skill" aria-label={`Remove ${skill}`} onClick={() => remove(skill)}><Cross /></button>
            </li>
          ))}
          {skills.length < most && (
            <li>
              <button type="button" className="skill-row me-add-skill" ref={addRef} onClick={() => onPicking(true)}>
                Add a skill <Plus />
              </button>
            </li>
          )}
        </ul>
      )}
    </section>
  )
}
