import { useState } from 'react'
import { fileSize, scriptProblem } from '../project/creator/editDraft'
import { RadioRows } from '../project/creator/RadioRows'
import { FileInput } from '../site/FileInput'
import { filmLine, READERS } from './filmDraft'

/**
 * The script on one side, and on the other the film as people will see it with the button that publishes it
 * @param reminder - what is still missing, once somebody tried to publish
 * @param failure - why publishing did not work
 */
export function PublishScreen({ film, picture, reminder, failure, publishing, onChange, onPublish }) {
  const title = film.title.trim()
  const line = filmLine(film)

  return (
    <div className="film-screen film-halves">
      <section className="film-script" aria-labelledby="film-script-title" inert={publishing}>
        <h2 id="film-script-title">Add the script</h2>
        <ScriptPicker file={film.scriptFile} onChange={(scriptFile) => onChange({ scriptFile })} />
        <h3>Who can read it?</h3>
        <RadioRows
          name="film-readers"
          label="Who can read the script"
          options={READERS}
          value={film.scriptVisibility}
          onChange={(scriptVisibility) => onChange({ scriptVisibility })}
        />
      </section>
      <section className="film-last" aria-label="Publish your film">
        <div className="film-glow" aria-hidden="true">{picture && <img src={picture} alt="" />}</div>
        <div className="film-cover" aria-hidden="true">
          {picture ? <img src={picture} alt="" /> : <span data-empty={!title || undefined}>{title || 'Your poster'}</span>}
        </div>
        <h3 data-empty={!title || undefined}>{title || 'Your film'}</h3>
        {line && <p className="film-about">{line}</p>}
        <button type="button" className="site-button" aria-disabled={publishing || undefined} onClick={onPublish}>
          {publishing ? 'Publishing…' : 'Publish Project'}
        </button>
        {publishing && <p className="film-told" role="status">Please keep this page open until it is done.</p>}
        {failure && <p className="film-told film-problem" role="alert">{failure}</p>}
        {reminder && <p className="film-told film-problem">{reminder}</p>}
      </section>
    </div>
  )
}

function ScriptPicker({ file, onChange }) {
  const [problem, setProblem] = useState('')

  const pick = (chosen) => {
    const message = scriptProblem(chosen)
    setProblem(message)
    if (!message) onChange(chosen)
  }

  const remove = () => {
    onChange(null)
    setProblem('')
    document.getElementById('film-script').focus({ preventScroll: true }) // this button is about to go away
  }

  return (
    <div className="film-file">
      <svg viewBox="0 0 40 50" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M2 2H26L38 14V48H2zM26 2V14H38M10 24H30M10 31H30M10 38H22" /></svg>
      <div>
        <h3>{file ? file.name : 'No script yet'}</h3>
        <p id="film-script-note" role="status" className={problem ? 'film-problem' : undefined}>
          {problem || (file ? `${fileSize(file)}. PDF, up to 25 MB` : 'PDF, up to 25 MB. You can also leave it out.')}
        </p>
      </div>
      <FileInput
        id="film-script"
        label={file ? 'Replace script' : 'Add a script'}
        accept="application/pdf,.pdf"
        describedBy="film-script-note"
        onPick={pick}
      />
      <span className="film-file-links">
        <label htmlFor="film-script" className="site-underlined">{file ? 'Replace' : 'Add a PDF'}</label>
        {file && <button type="button" className="site-underlined" aria-label="Remove script" onClick={remove}>Remove</button>}
      </span>
    </div>
  )
}
