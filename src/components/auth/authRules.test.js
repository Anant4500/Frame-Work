import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  checkEmail, checkLogin, checkNewPassword, checkNewPerson, forgotAnswer, loginAnswer, NEW_PERSON, registerAnswer,
  resendAnswer, resetAnswer, safeDestination, toNewProfile,
} from './authRules.js'

test('after the login somebody only goes to a page of this site', () => {
  assert.equal(safeDestination('/project/7?a=1#team'), '/project/7?a=1#team')
  for (const from of [undefined, null, 5, '', 'profile', 'https://x.test', '//x.test', '/\\x.test', 'javascript:alert(1)']) {
    assert.equal(safeDestination(from), '/')
  }
})

test('an email address is needed, and has to look like one', () => {
  assert.equal(checkEmail({ email: ' meera@example.com ' }), null)
  assert.deepEqual(checkEmail({ email: '  ' }), { email: 'is missing' })
  for (const email of ['meera', 'meera@example', '@example.com', 'a b@example.com']) {
    assert.deepEqual(checkEmail({ email }), { email: 'doesn’t look right' })
  }
})

test('for the login any password will do, also an old short one', () => {
  assert.equal(checkLogin({ email: 'a@b.co', password: 'x' }), null)
  assert.deepEqual(Object.keys(checkLogin({ email: '', password: '' })), ['email', 'password'])
})

test('a new password has a length, and is typed twice', () => {
  assert.equal(checkNewPassword({ password: 'abcdef', again: 'abcdef' }), null)
  assert.deepEqual(checkNewPassword({ password: '', again: '' }), { password: 'is missing' })
  assert.deepEqual(checkNewPassword({ password: 'abcde', again: 'abcde' }), { password: 'needs 6 characters or more' })
  assert.deepEqual(checkNewPassword({ password: 'abcdef', again: 'abcdeF' }), { again: 'is not the same' })
})

const meera = {
  ...NEW_PERSON, name: ' Meera Shah ', email: 'meera@example.com', phone: ' 98765 ', city: ' mumbai ', password: 'abcdef',
  bio: ' I edit. ', experience: 'Student',
}

test('everything about a new person is needed but the introduction and the experience', () => {
  assert.equal(checkNewPerson({ ...meera, bio: '', experience: '', skills: ['Foley'] }), null)
  assert.deepEqual(Object.keys(checkNewPerson({ ...NEW_PERSON, name: '  ', skills: [] })),
    ['name', 'email', 'phone', 'city', 'password', 'skills'])
  assert.deepEqual(checkNewPerson({ ...meera, skills: [] }), { skills: 'Please pick at least one.' })
})

test('each side sends only what it was asked', () => {
  assert.deepEqual(toNewProfile(meera, 'creator'), {
    role: 'creator', name: 'Meera Shah', phone: '98765', location: 'Mumbai', bio: 'I edit.', experience_level: null,
    availability: null,
  })
  assert.deepEqual(toNewProfile(meera, 'collaborator'), {
    role: 'collaborator', name: 'Meera Shah', phone: '98765', location: 'Mumbai', bio: null, experience_level: 'Student',
    availability: 'Available',
  })
  assert.equal(toNewProfile({ ...meera, bio: '  ' }, 'creator').bio, null)
  assert.equal(toNewProfile({ ...meera, experience: '' }, 'collaborator').experience_level, null)
})

test('what Supabase says becomes something to act on', () => {
  const says = (message, status) => Object.assign(new Error(message), { status })
  assert.equal(loginAnswer(says('Invalid login credentials', 400)).kind, 'mismatch')
  assert.equal(loginAnswer(says('Email not confirmed', 400)).kind, 'unconfirmed')
  assert.equal(loginAnswer(says('Request rate limit reached', 429)).kind, 'often')
  assert.match(loginAnswer(says('Failed to fetch')).message, /couldn’t log you in. Check your internet/)
  assert.match(loginAnswer(says('Load failed')).message, /Check your internet/)
  assert.equal(loginAnswer(says('Database error querying schema', 500)).message, 'We couldn’t log you in. Please try again.')
  assert.equal(loginAnswer(undefined).kind, 'other')
  for (const odd of ['Session could not be created', 'Password hash is broken']) {
    assert.equal(loginAnswer(says(odd, 500)).message, 'We couldn’t log you in. Please try again.')
  }
  assert.equal(registerAnswer(says('User already registered')).kind, 'taken')
  assert.deepEqual(registerAnswer(says('Password should be at least 6 characters.', 422)).notes, { password: 'is too easy to guess' })
  assert.deepEqual(registerAnswer(says('Unable to validate email address: invalid format', 422)).notes, { email: 'doesn’t look right' })
  assert.deepEqual(registerAnswer(says('Email address "a@b.co" is invalid', 400)).notes, { email: 'doesn’t look right' })
})

test('a reset link, and the new password', () => {
  const says = (message, status) => Object.assign(new Error(message), { status })
  assert.equal(forgotAnswer(says('For security purposes, you can only request this after 43 seconds.', 429)).kind, 'often')
  assert.match(forgotAnswer(says('Failed to fetch')).message, /^We couldn’t send the link/)
  assert.deepEqual(resetAnswer(says('New password should be different from the old password.', 422)).notes, { password: 'is the same as before' })
  assert.match(resetAnswer(says('Auth session missing!', 400)).message, /This link has stopped working/)
  assert.deepEqual(resetAnswer(says('Password is known to be weak and easy to guess', 422)).notes, { password: 'is too easy to guess' })
})

test('asking for the email again', () => {
  const says = (message, status) => Object.assign(new Error(message), { status })
  assert.equal(resendAnswer(says('For security purposes, you can only request this after 43 seconds.', 429)),
    'Please wait a minute before you ask for another one.')
  assert.equal(resendAnswer(says('Failed to fetch')), 'We couldn’t send it. Check your internet connection and try again.')
  assert.equal(resendAnswer(says('Error sending confirmation email', 500)), 'We couldn’t send it. Please try again.')
  assert.equal(resendAnswer(says('Email address is invalid')), 'We couldn’t send it. Please try again.')
})
