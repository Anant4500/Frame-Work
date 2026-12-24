import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/useAuth'
import {
  AVAILABILITY_OPTIONS, EXPERIENCE_OPTIONS, MAX_BIO_LENGTH, POPULAR_COLLABORATOR_SKILLS,
} from '../../data/profileSkills'
import { useIsHere } from '../../hooks/useIsHere'
import { ChoiceBlank } from '../blanks/Blanks'
import { toOptions, toWords } from '../blanks/choices'
import { mostSkills } from '../skills/skillList'
import { SkillPicker } from '../skills/SkillPicker'
import { checkNewPerson, registerAnswer, toNewProfile } from './authRules'
import { EmailField, Field, PasswordField } from './Field'
import { Strip } from './Strip'
import { useFieldNotes } from './useFieldNotes'

/** What is picked stands on top of the list, and then what most people do. A creator's list is in that order already. */
const FIRST_SKILLS = {
  creator: (mine) => mine,
  collaborator: (mine) => [...mine, ...POPULAR_COLLABORATOR_SKILLS],
}

/** Everything for a new account on one screen: on the left who you are, on the right what you do */
export function JoinForm({ role, person, onChange }) {
  const { register } = useAuth()
  const navigate = useNavigate()
  const isHere = useIsHere()
  const isCreator = role === 'creator'
  const values = { ...person, skills: person.skills[role] }
  const { skills } = values
  const [noteOf, refuse] = useFieldNotes(values)
  const [answer, setAnswer] = useState(null) // to the last try, with the email it was about
  const [busy, setBusy] = useState(false)

  const change = (part) => {
    if (!busy) onChange((current) => ({ ...current, ...part }))
  }

  const submit = async (e) => {
    e.preventDefault()
    if (busy) return
    const notes = checkNewPerson(values)
    if (notes) {
      refuse(notes)
      return
    }
    setAnswer((current) => current && { ...current, old: true })
    setBusy(true)
    const email = person.email.trim()
    try {
      const { needsEmailConfirmation } = await register(email, person.password, toNewProfile(person, role), skills)
      // Otherwise they are logged in now, and the page leads on by itself
      if (needsEmailConfirmation && isHere.current) navigate(`/register?as=${role}`, { state: { sentTo: email } })
    } catch (error) {
      console.error('Registration error:', error)
      if (!isHere.current) return
      const { notes: wrong, ...rest } = registerAnswer(error)
      if (wrong) refuse(wrong)
      else setAnswer({ ...rest, email: person.email })
      if (rest.kind === 'taken') document.getElementById('auth-email').focus()
    } finally {
      setBusy(false)
    }
  }

  const field = (name, label, placeholder, autoComplete) => ({
    name,
    label,
    placeholder,
    autoComplete,
    value: person[name],
    note: noteOf(name),
    readOnly: busy,
    onChange: (text) => change({ [name]: text }),
  })

  const isTaken = answer?.kind === 'taken'
  const isTakenEmail = isTaken && !answer.old && answer.email === person.email

  return (
    <form className="join" noValidate aria-labelledby="auth-title" onSubmit={submit}>
      <section className="join-person" data-role={role} aria-label="Your account">
        <div className="join-head">
          <h1 id="auth-title">Join as a {role}</h1>
          <Link to="/register" className="site-underlined" aria-label="Change how you join">Change</Link>
        </div>
        {isTaken && (
          <Strip old={!isTakenEmail}>
            This email is already registered. <Link to="/login" state={{ email: person.email }} className="site-underlined">Log in</Link>
            {' '}or <Link to="/forgot-password" state={{ email: person.email }} className="site-underlined">reset your password</Link>.
          </Strip>
        )}
        <Field {...field('name', 'Name', 'Your full name', 'name')} maxLength={80} />
        <EmailField {...field('email', 'Email', 'you@example.com', 'email')} isWrong={Boolean(isTakenEmail || noteOf('email'))} />
        <div className="join-pair">
          <Field {...field('phone', 'Phone', '+91 98765 43210', 'tel')} type="tel" maxLength={30} />
          <Field {...field('city', 'City', 'Where you usually work', 'address-level2')} maxLength={100} />
        </div>
        <PasswordField {...field('password', 'Password', 'At least 6 characters', 'new-password')} />
      </section>

      <section className="join-work" aria-labelledby="auth-skills">
        <div className="join-label">
          <h2 id="auth-skills" tabIndex={-1}>What you do</h2>
          <span>{skills.length} of {mostSkills(role)}</span>
        </div>
        <SkillPicker
          role={role}
          skills={skills}
          first={FIRST_SKILLS[role]}
          problem={noteOf('skills')}
          onChange={(next) => change({ skills: { ...person.skills, [role]: next } })}
        />
        {isCreator
          ? <Introduction value={person.bio} onChange={(bio) => change({ bio })} />
          : <Availability person={person} onChange={change} />}
        {answer?.message && <Strip old={answer.old}>{answer.message}</Strip>}
        <button type="submit" className="site-button" aria-disabled={busy || undefined}>
          {busy ? 'Creating your account…' : 'Create Account'}
        </button>
        <p className="join-note">You can add your photo {isCreator ? '' : 'and resume '}after you confirm your email.</p>
        <p className="join-login">Already have an account? <Link to="/login" className="site-underlined">Login</Link></p>
      </section>
    </form>
  )
}

function Introduction({ value, onChange }) {
  return (
    <>
      <div className="join-label join-label--about">
        <h2><label htmlFor="auth-bio">About you</label></h2>
        <span>{value ? `${value.length} of ${MAX_BIO_LENGTH}` : 'If you like'}</span>
      </div>
      <textarea
        id="auth-bio"
        className="join-bio"
        placeholder="your work, your style and what you want to make"
        maxLength={MAX_BIO_LENGTH}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </>
  )
}

function Availability({ person, onChange }) {
  const [editing, setEditing] = useState(null) // the blank that is being filled in

  const blank = (field, label) => ({
    id: `auth-${field}`,
    label,
    value: person[field],
    words: toWords(person[field]),
    hint: field,
    isOpen: editing === field,
    onOpen: () => setEditing(field),
    onClose: () => setEditing(null),
    onChange: (value) => onChange({ [field]: value }),
  })

  return (
    <div className="join-sentence">
      <ChoiceBlank {...blank('experience', 'Your experience')} options={toOptions(EXPERIENCE_OPTIONS, person.experience)} />
      {' '}level.{' '}
      <ChoiceBlank {...blank('availability', 'Your availability')} options={toOptions(AVAILABILITY_OPTIONS)} />
      {' '}for work.
    </div>
  )
}
