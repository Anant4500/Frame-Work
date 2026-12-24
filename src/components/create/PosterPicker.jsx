import { useState } from 'react'
import { posterProblem } from '../project/creator/editDraft'
import { FileInput } from '../site/FileInput'

/**
 * The poster, or an empty frame that asks for one
 * @param picture - the address of the chosen file; there a moment later than the file itself
 */
export function PosterPicker({ file, picture, onChange }) {
  const [problem, setProblem] = useState('')

  const pick = (chosen) => {
    const message = posterProblem(chosen)
    setProblem(message)
    if (!message) onChange(chosen)
  }

  const remove = () => {
    onChange(null)
    setProblem('')
    document.getElementById('film-poster').focus({ preventScroll: true }) // this button is about to go away
  }

  const refuse = () => {
    onChange(null)
    setProblem('This picture can’t be opened. Please choose another one.')
  }

  return (
    <div className="film-poster">
      <div className="film-frame" data-empty={!file || undefined}>
        {picture && <img src={picture} alt="Your poster" onError={refuse} />}
        {!file && (
          <p aria-hidden="true">
            <svg viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M11 2V20M2 11H20" /></svg>
            <strong>Add a poster</strong>
            <span>Upright, best at 1200 × 1800</span>
          </p>
        )}
        <FileInput
          id="film-poster"
          label={file ? 'Change poster' : 'Add a poster. Upright, best at 1200 × 1800.'}
          accept="image/jpeg,image/png,image/webp"
          describedBy="film-poster-note"
          onPick={pick}
        />
      </div>
      <div className="film-under">
        {file && (
          <span>
            <label htmlFor="film-poster" className="site-underlined">Change poster</label>
            <button type="button" className="site-underlined" aria-label="Remove poster" onClick={remove}>Remove</button>
          </span>
        )}
        <p id="film-poster-note" role="status" className={problem ? 'film-problem' : undefined}>
          {problem || (file ? 'Up to 10 MB' : 'JPG, PNG or WebP, up to 10 MB')}
        </p>
      </div>
    </div>
  )
}
