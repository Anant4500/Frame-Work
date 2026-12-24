import { useState } from 'react'

/**
 * One line to fill in
 * @param name - the control gets the id "auth-…" from it
 * @param note - what is wrong; it goes on after the label: "Email" "is missing"
 * @param across - stands across from the label
 * @param inside - stands in the box, behind what is typed
 * @param onChange - gets the new text
 */
export function Field({ name, label, note, isWrong = Boolean(note), across, inside, onChange, ...rest }) {
  const id = `auth-${name}`
  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}{note && <em> {note}</em>}</label>
      <div className="auth-box" data-wrong={isWrong || undefined}>
        <input id={id} name={name} required aria-invalid={isWrong || undefined} onChange={(e) => onChange(e.target.value)} {...rest} />
        {inside}
      </div>
      {across && <div className="auth-across">{across}</div>}
    </div>
  )
}

/** @param what - what the button says it shows, for people who can't see where it stands */
export function PasswordField({ what = 'password', ...rest }) {
  const [isShown, setShown] = useState(false)
  return (
    <Field
      {...rest}
      type={isShown ? 'text' : 'password'}
      autoCapitalize="none"
      spellCheck={false}
      inside={(
        <button type="button" className="site-underlined" aria-label={`${isShown ? 'Hide' : 'Show'} ${what}`} onClick={() => setShown(!isShown)}>
          {isShown ? 'Hide' : 'Show'}
        </button>
      )}
    />
  )
}

export function EmailField(props) {
  return <Field name="email" label="Email" type="email" placeholder="you@example.com" autoComplete="email" {...props} />
}
