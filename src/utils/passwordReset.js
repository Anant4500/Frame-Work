export const MIN_PASSWORD_LENGTH = 6

/** Returns a message to show the user, or '' when the new password can be submitted. */
export function validateNewPassword(password, confirmation) {
  if (!password) return 'Please enter a new password.'
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`
  }
  if (password !== confirmation) return 'The two passwords do not match.'
  return ''
}

/** Turns Supabase Auth errors into safe, friendly messages. */
export function getPasswordResetErrorMessage(err) {
  const msg = (err?.message || '').toLowerCase()

  if (err?.status === 429 || msg.includes('rate limit') || msg.includes('too many') || msg.includes('for security purposes')) {
    return 'Too many requests. Please wait a little and try again.'
  }
  if (msg.includes('different from the old')) {
    return 'Please choose a password you have not used for this account before.'
  }
  if (msg.includes('session') || msg.includes('expired') || msg.includes('reauthentication')) {
    return 'This reset link has expired. Please request a new one.'
  }
  if (msg.includes('password')) {
    return 'That password is too weak. Please choose a longer or less common one.'
  }
  if (msg.includes('email') && msg.includes('invalid')) {
    return 'Please enter a valid email address.'
  }
  if (msg.includes('failed to fetch') || msg.includes('network')) {
    return 'Unable to connect. Check your connection and try again.'
  }
  return 'Something went wrong. Please try again.'
}
