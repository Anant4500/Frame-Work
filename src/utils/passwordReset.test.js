import test from 'node:test'
import assert from 'node:assert/strict'
import { getPasswordResetErrorMessage, validateNewPassword } from './passwordReset.js'

test('a new password must be present, long enough and confirmed', () => {
  assert.match(validateNewPassword('', ''), /enter a new password/)
  assert.match(validateNewPassword('12345', '12345'), /at least 6/)
  assert.match(validateNewPassword('longenough', 'different'), /do not match/)
  assert.equal(validateNewPassword('longenough', 'longenough'), '')
})

test('auth errors become friendly messages without raw details', () => {
  const message = (text, status) => getPasswordResetErrorMessage({ message: text, status })
  assert.match(message('email rate limit exceeded', 429), /wait a little/)
  assert.match(message('For security purposes, you can only request this after 40 seconds.'), /wait a little/)
  assert.match(message('New password should be different from the old password.'), /not used for this account/)
  assert.match(message('Auth session missing!'), /expired/)
  assert.match(message('Password should be at least 8 characters.'), /too weak/)
  assert.match(message('Failed to fetch'), /connection/)
  assert.equal(message('secret internal detail'), 'Something went wrong. Please try again.')
  assert.equal(getPasswordResetErrorMessage(undefined), 'Something went wrong. Please try again.')
})
