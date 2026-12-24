import { useRef, useState } from 'react'
import { LONGEST_MESSAGE, lettersLeft } from './chatPage'

/** What somebody has typed but not sent, for when they look at another page in between: { chat's name: text } */
const drafts = new Map()

/**
 * Where a message is written. Enter sends it, Shift and Enter start a new line.
 * @param name - of this chat, different for every film and person
 */
export function WriteBox({ name, onSend }) {
  const [text, setText] = useState(() => drafts.get(name) || '')
  const boxRef = useRef(null)
  const left = lettersLeft(text)

  const write = (next) => {
    drafts.set(name, next)
    setText(next)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const message = text.trim()
    boxRef.current.focus()
    if (!message) return
    onSend(message)
    write('')
  }

  const handleKeyDown = (e) => {
    // While a word is being composed, as in Hindi or Japanese, Enter only finishes the word
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) handleSubmit(e)
  }

  return (
    <form className="chat-write" onSubmit={handleSubmit}>
      {left && <p className="chat-left" role="status">{left}</p>}
      {/* The CSS writes the same text behind the box, which makes it as high as that */}
      <div className="chat-box" data-text={text}>
        <textarea
          ref={boxRef}
          rows={1}
          aria-label="Write to the team"
          placeholder="Write to the team"
          maxLength={LONGEST_MESSAGE}
          enterKeyHint="send"
          value={text}
          onChange={(e) => write(e.target.value)}
          onKeyDown={handleKeyDown}
        />
      </div>
      <button type="submit" className="site-button">Send</button>
    </form>
  )
}
