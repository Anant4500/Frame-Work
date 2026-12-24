// What the login pages check and say, kept apart from how it looks. No React here, so it can be tested alone.
//
// What is wrong with a field is a note that goes on after its label: { password: 'is missing' } reads "Password is
// missing". What Supabase answers is { notes } for a field, or else { kind, message }.
import { ONE_PLACE } from '../project/locationSuggestions.js'

const MIN_PASSWORD_LENGTH = 6

/** Where to go after the login: only to a page of this site */
export const safeDestination = (from) => (typeof from === 'string' && /^\/(?![/\\])/.test(from) ? from : '/')

// ---------- before anything is sent ----------

const MISSING = 'is missing'
const NO_EMAIL = 'doesn’t look right'

const emailNote = (email) => {
  if (!email.trim()) return MISSING
  return /^\S+@\S+\.\S+$/.test(email.trim()) ? '' : NO_EMAIL
}

const newPasswordNote = (password) => {
  if (!password) return MISSING
  return password.length < MIN_PASSWORD_LENGTH ? `needs ${MIN_PASSWORD_LENGTH} characters or more` : ''
}

/** @returns only the notes that say something, or null */
function filled(notes) {
  const said = Object.entries(notes).filter(([, note]) => note)
  return said.length > 0 ? Object.fromEntries(said) : null
}

export const checkEmail = ({ email }) => filled({ email: emailNote(email) })

export const checkLogin = ({ email, password }) => filled({ email: emailNote(email), password: password ? '' : MISSING })

export const checkNewPassword = ({ password, again }) => filled({
  password: newPasswordNote(password),
  again: again === password ? '' : 'is not the same',
})

// ---------- a new account ----------

/** What somebody has filled in on the Register page. Each side keeps its own skills when the other one is looked at. */
export const NEW_PERSON = {
  name: '',
  email: '',
  phone: '',
  city: '',
  password: '',
  skills: { creator: [], collaborator: [] },
  bio: '',
  experience: '',
  availability: 'Available',
}

export const checkNewPerson = ({ name, email, phone, city, password, skills }) => filled({
  name: name.trim() ? '' : MISSING,
  email: emailNote(email),
  phone: phone.trim() ? '' : MISSING,
  city: city.trim() ? '' : MISSING,
  password: newPasswordNote(password),
  skills: skills.length > 0 ? '' : 'Please pick at least one.',
})

/** The profile that goes with a new account, for register() */
export function toNewProfile(person, role) {
  const isCreator = role === 'creator'
  return {
    role,
    name: person.name.trim(),
    phone: person.phone.trim(),
    location: ONE_PLACE.tidy(person.city),
    bio: (isCreator && person.bio.trim()) || null,
    experience_level: (!isCreator && person.experience) || null,
    availability: isCreator ? null : person.availability,
  }
}

// ---------- what Supabase answers ----------

const KINDS = [
  ['often', 'rate limit', 'too many', 'for security purposes'],
  ['offline', 'failed to fetch', 'network', 'load failed'],
  ['mismatch', 'invalid login credentials', 'invalid credentials'],
  ['unconfirmed', 'email not confirmed'],
  ['taken', 'already registered', 'already been registered'],
  ['same', 'different from the old'],
  ['expired', 'session', 'expired', 'reauthentication'],
  ['weak', 'password'],
  ['noEmail', 'invalid email', 'validate email', 'email address'],
]

function kindOf(error) {
  if (error?.status === 429) return 'often'
  const text = (error?.message || '').toLowerCase()
  return KINDS.find(([, ...words]) => words.some((word) => text.includes(word)))?.[0] || 'other'
}

/** @param what - what didn't work, for "We couldn’t … Please try again." */
function answerTo(error, what) {
  const kind = kindOf(error)
  switch (kind) {
    case 'often':
      return { kind, message: 'Too many tries. Please wait a little and try again.' }
    case 'offline':
      return { kind, message: `We couldn’t ${what}. Check your internet connection and try again.` }
    case 'mismatch':
      return { kind, message: 'That email and password don’t match. Please try again.' }
    case 'noEmail':
      return { notes: { email: NO_EMAIL } }
    case 'weak':
      return { notes: { password: 'is too easy to guess' } }
    case 'same':
      return { notes: { password: 'is the same as before' } }
    case 'unconfirmed':
    case 'taken':
      return { kind }
    default:
      return { kind, message: `We couldn’t ${what}. Please try again.` }
  }
}

export function loginAnswer(error) {
  const answer = answerTo(error, 'log you in')
  // An old password can't be wrong in the way a new one can
  return answer.notes?.password ? answerTo(null, 'log you in') : answer
}

export const registerAnswer = (error) => answerTo(error, 'create your account')

export const forgotAnswer = (error) => answerTo(error, 'send the link')

export function resetAnswer(error) {
  const answer = answerTo(error, 'save your password')
  if (answer.kind !== 'expired') return answer
  return { ...answer, message: 'This link has stopped working. Press Cancel, and then ask for a new one.' }
}

export function resendAnswer(error) {
  const { kind, message } = answerTo(error, 'send it')
  if (kind === 'often') return 'Please wait a minute before you ask for another one.'
  return message || 'We couldn’t send it. Please try again.'
}
