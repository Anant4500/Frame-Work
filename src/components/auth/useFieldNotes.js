import { useState } from 'react'
import { flushSync } from 'react-dom'

/**
 * What is wrong with the fields of a form. A note goes away as soon as its field is changed.
 * @param values - what is filled in: { email, password }. The control for "email" has the id "auth-email".
 * @returns noteOf(field), and a function that takes new notes and leads to the first of them
 */
export function useFieldNotes(values) {
  const [checked, setChecked] = useState({ notes: {}, values })

  const noteOf = (field) => (values[field] === checked.values[field] ? checked.notes[field] : undefined)

  const refuse = (notes) => {
    // At once, so that the note is already there to be read out with the field
    flushSync(() => setChecked({ notes, values }))
    document.getElementById(`auth-${Object.keys(notes)[0]}`).focus()
  }

  return [noteOf, refuse]
}
