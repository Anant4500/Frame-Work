import { useCallback, useEffect, useState } from 'react'

const SHOWN_FOR = 5000

/** A short message in the corner that goes away by itself. Returns its text (or null) and a function to say something. */
export function useNote() {
  const [note, setNote] = useState(null)

  useEffect(() => {
    if (!note) return
    const timer = setTimeout(() => setNote(null), SHOWN_FOR)
    return () => clearTimeout(timer)
  }, [note])

  // An object, so that saying the same thing twice shows it for the full time again
  const say = useCallback((text) => setNote({ text }), [])
  return [note?.text || null, say]
}
