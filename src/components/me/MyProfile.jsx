import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'
import { useAfterPress } from '../../hooks/useAfterPress'
import { useIsHere } from '../../hooks/useIsHere'
import { usePicture } from '../../hooks/usePicture'
import SiteFooter from '../site/SiteFooter'
import SiteHeader from '../site/SiteHeader'
import { useNote } from '../site/useNote'
import { AboutYou } from './AboutYou'
import { LeaveDialog } from './LeaveDialog'
import { MyFilms } from './MyFilms'
import { Person } from './Person'
import { PrivateDetails } from './PrivateDetails'
import { changedFields, changesText, findProblem, toProfile } from './profilePage'
import { saveProfile } from './profileRequests'
import { SaveBar } from './SaveBar'
import { WhatYouDo } from './WhatYouDo'

/** Where the keyboard goes when something about a field has to be put right */
const CONTROLS = { name: 'me-name', bio: 'me-bio', skills: 'me-skills-title' }

/** Your own profile. Everything is changed right where it stands, and only kept once "Save Changes" is pressed. */
export function MyProfile({ user }) {
  const { updateUser } = useAuth()
  const navigate = useNavigate()
  const saved = useMemo(() => toProfile(user), [user])
  const [changes, setChanges] = useState({}) // only the fields that somebody touched
  const [editing, setEditing] = useState(null) // the blank that is being filled in
  const [picking, setPicking] = useState(false) // whether the list of skills is open
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState(null) // { message, field }
  const [leavingFor, setLeavingFor] = useState(null) // the page somebody wants to go to with unsaved changes
  const picture = usePicture(changes.photo)
  const afterPress = useAfterPress()
  const isHere = useIsHere()
  const mainRef = useRef(null)
  const [note, say] = useNote()

  const profile = { ...saved, ...changes }
  const fields = changedFields(saved, changes)
  const hasChanges = fields.length > 0

  // Closing the tab or loading the page again
  useEffect(() => {
    if (!hasChanges) return
    const ask = (e) => e.preventDefault()
    window.addEventListener('beforeunload', ask)
    return () => window.removeEventListener('beforeunload', ask)
  }, [hasChanges])

  // Everything is saved, or given up
  useEffect(() => {
    if (leavingFor && !hasChanges) navigate(leavingFor)
  }, [leavingFor, hasChanges, navigate])

  // Here and not where it is found out, because a window that closes gives the keyboard back to what opened it
  useEffect(() => {
    if (failure?.field) document.getElementById(CONTROLS[failure.field]).focus()
  }, [failure])

  /** For every link on the page, also in the header and the footer */
  const askBeforeLeaving = (e) => {
    if (!hasChanges || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
    const link = e.target.closest('a[href]')
    if (!link || link.target === '_blank' || link.origin !== window.location.origin) return
    if (link.pathname === window.location.pathname) return
    e.preventDefault()
    setLeavingFor(`${link.pathname}${link.search}${link.hash}`)
  }

  /** @param part - the fields that change; undefined puts back what is saved */
  const change = (part) => {
    setChanges((current) => Object.fromEntries(Object.entries({ ...current, ...part }).filter(([, value]) => value !== undefined)))
    setFailure(null)
  }

  const blank = (field, label) => ({
    id: `me-${field}`,
    label,
    value: profile[field],
    isOpen: editing === field,
    isWrong: failure?.field === field,
    noteId: 'me-save-note',
    onOpen: () => setEditing(field),
    onClose: () => afterPress(() => {
      // Going to another window takes the focus away too, but not for good
      if (document.activeElement?.id !== `me-${field}`) setEditing((current) => (current === field ? null : current))
    }),
    onChange: (next) => {
      if (typeof next === 'string') change({ [field]: next })
      // Tidied up when the field is left, which puts nothing right by itself
      else setChanges((current) => ({ ...current, [field]: next(field in current ? current[field] : saved[field]) }))
    },
  })

  /** The buttons that were used are about to go away */
  const finish = () => {
    setChanges({})
    setFailure(null)
    setPicking(false)
    mainRef.current.focus({ preventScroll: true })
  }

  const refuse = (problem) => {
    setFailure(problem)
    setLeavingFor(null)
  }

  const save = async () => {
    if (saving) return
    const problem = findProblem(profile, fields, user.role)
    if (problem) {
      refuse(problem)
      return
    }
    setFailure(null)
    setSaving(true)
    const result = await saveProfile(user, profile, fields)
    updateUser(result.user) // the header shows the name and photo too, also when somebody has gone to another page
    if (!isHere.current) return
    setSaving(false)
    if (result.message) {
      setChanges((current) => Object.fromEntries(result.left.map((field) => [field, current[field]])))
      refuse({ message: result.message })
      return
    }
    finish()
    say('Profile saved')
  }

  return (
    <div className="site me-page" data-changed={hasChanges || undefined} onClickCapture={askBeforeLeaving}>
      <SiteHeader section="/profile" />
      <main ref={mainRef} tabIndex={-1}>
        <div inert={saving}>
          <div className="me-screen me-first" data-picking={picking || undefined}>
            <Person user={user} profile={profile} picture={picture} blank={blank} onChange={change} />
            <AboutYou value={profile.bio} onChange={(bio) => change({ bio })} />
            <WhatYouDo
              role={user.role}
              skills={profile.skills}
              picking={picking}
              onPicking={setPicking}
              onChange={(skills) => change({ skills })}
            />
          </div>
          <MyFilms user={user} />
          <PrivateDetails user={user} profile={profile} blank={blank} say={say} onChange={change} />
        </div>
        {hasChanges && (
          <SaveBar text={changesText(fields)} failure={failure?.message} saving={saving} onCancel={finish} onSave={save} />
        )}
      </main>
      <SiteFooter />
      <div className="site-note" role="status">{note && <p>{note}</p>}</div>
      {leavingFor && hasChanges && (
        <LeaveDialog
          text={changesText(fields)}
          saving={saving}
          onStay={() => setLeavingFor(null)}
          onLeave={() => setChanges({})}
          onSave={save}
        />
      )}
    </div>
  )
}
