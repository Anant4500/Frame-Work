import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { MAX_TAG_LENGTH } from '../../utils/projectDetailsFormatters'
import { addTypedTag, hasMostTags } from '../project/creator/editDraft'

/**
 * Words that describe the film, such as "Student Film". Enter adds one and goes on with the next.
 * @param afterPress - see useAfterPress
 */
export function FilmTags({ film, afterPress, onChange }) {
  const [adding, setAdding] = useState(false)
  const [problem, setProblem] = useState('')
  const inputRef = useRef(null)
  const { tags, tagText } = film
  const isFull = hasMostTags(film)

  /** @returns whether nothing is left in the field */
  const add = () => {
    const { problem: found } = addTypedTag(film)
    onChange((current) => addTypedTag(current).draft)
    setProblem(found?.message || '')
    return !found
  }

  const close = () => {
    flushSync(() => {
      setAdding(false)
      setProblem('')
      onChange({ tagText: '' })
    })
    document.getElementById('film-add-tag').focus()
  }

  const remove = (index) => {
    if (isFull) setAdding(false) // or the field would come back by itself
    onChange({ tags: tags.filter((_, i) => i !== index) })
    // The button that was pressed is about to go away
    document.getElementById(index > 0 ? `film-tag-${index - 1}` : 'film-add-tag')?.focus()
  }

  const handleKeyDown = (e) => {
    if (e.nativeEvent.isComposing) return
    if (e.key === 'Escape') {
      close()
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (!tagText.trim()) close()
      else add()
    }
  }

  // Leaving the field adds what was typed too. It stays open only while there is something to put right.
  const handleBlur = () => afterPress(() => {
    // Going to another window takes the focus away too, but not for good
    if (document.activeElement !== inputRef.current && add()) setAdding(false)
  })

  return (
    <div className="film-tags">
      {tags.length > 0 && (
        <ul aria-label="Tags">
          {tags.map((tag, i) => (
            <li key={tag}>
              {tag}
              <button type="button" id={`film-tag-${i}`} aria-label={`Remove tag ${tag}`} onClick={() => remove(i)}>
                <svg viewBox="0 0 16 16" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M2 2l12 12M14 2L2 14" /></svg>
              </button>
            </li>
          ))}
        </ul>
      )}
      {adding && !isFull ? (
        <input
          type="text"
          id="film-tag"
          ref={inputRef}
          autoFocus
          aria-label="New tag. Press Enter to add it."
          aria-invalid={Boolean(problem) || undefined}
          aria-describedby={problem ? 'film-tag-problem' : undefined}
          autoComplete="off"
          enterKeyHint="done"
          maxLength={MAX_TAG_LENGTH}
          value={tagText}
          onChange={(e) => {
            onChange({ tagText: e.target.value })
            setProblem('')
          }}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
        />
      ) : isFull ? (
        <span>That’s the most tags you can add</span>
      ) : (
        <button type="button" id="film-add-tag" className="film-add-tag" onClick={() => setAdding(true)}>
          <svg viewBox="0 0 22 22" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M11 3V19M3 11H19" /></svg>
          Add a tag
        </button>
      )}
      {problem && <p className="film-problem" id="film-tag-problem" role="alert">{problem}</p>}
    </div>
  )
}
