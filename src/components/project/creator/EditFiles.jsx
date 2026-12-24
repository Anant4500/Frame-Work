import { usePicture } from '../../../hooks/usePicture'
import { fileSize, posterProblem, SCRIPT_READERS, scriptProblem } from './editDraft'
import { RadioRows } from './RadioRows'

export function EditFiles({ project, draft, problem, onChange, onProblem }) {
  const newPoster = usePicture(draft.posterFile)
  const poster = newPoster || project.poster_url
  const { posterFile, scriptFile } = draft

  const pickPoster = (file) => {
    const message = posterProblem(file)
    if (message) onProblem({ field: 'edit-poster', message })
    else onChange({ posterFile: file })
  }
  const pickScript = (file) => {
    const message = scriptProblem(file)
    if (message) onProblem({ field: 'edit-script', message })
    else onChange({ scriptFile: file })
  }

  return (
    <div className="manage-files">
      <div className="manage-poster">
        {poster
          ? <img src={poster} alt={newPoster ? 'New poster preview' : 'Current poster'} />
          : <span aria-hidden="true">{draft.title}</span>}
        <div>
          <h3>Poster</h3>
          <FileNote file={posterFile} ready="Ready to replace on save" onCancel={() => onChange({ posterFile: null })}>
            JPG, PNG or WebP, up to 10 MB. Best at 1200 × 1800 px (2:3).
          </FileNote>
        </div>
        <FileButton id="edit-poster" accept="image/jpeg,image/png,image/webp" problem={problem} onPick={pickPoster}>
          {posterFile ? 'Choose Another' : project.poster_url ? 'Replace Poster' : 'Upload Poster'}
        </FileButton>
      </div>

      <div>
        <div className="manage-script">
          <div>
            <h3>Script</h3>
            <FileNote file={scriptFile} ready="Ready to upload on save" onCancel={() => onChange({ scriptFile: null })}>
              {project.script_url ? 'Script uploaded.' : 'No script uploaded.'} PDF only, up to 25 MB.
            </FileNote>
          </div>
          <FileButton id="edit-script" accept="application/pdf,.pdf" problem={problem} onPick={pickScript}>
            {scriptFile ? 'Choose Another' : project.script_url ? 'Replace Script' : 'Upload Script'}
          </FileButton>
        </div>
        <h3 className="manage-label">Who can read the script</h3>
        <RadioRows
          name="edit-readers"
          label="Who can read the script"
          options={SCRIPT_READERS}
          value={draft.scriptVisibility}
          onChange={(scriptVisibility) => onChange({ scriptVisibility })}
        />
      </div>
    </div>
  )
}

/** What kind of file is needed, or which one was chosen */
function FileNote({ file, ready, onCancel, children }) {
  if (!file) return <p>{children}</p>
  return (
    <p role="status">
      <span className="manage-filename">{file.name}</span> ({fileSize(file)})
      <span className="manage-ready">{ready}</span>
      <button type="button" className="manage-link" aria-label={`Don’t use ${file.name}`} onClick={onCancel}>Cancel</button>
    </p>
  )
}

function FileButton({ id, accept, problem, onPick, children }) {
  const isWrong = problem?.field === id
  return (
    <label className="site-button site-button--line manage-upload">
      {children}
      <input
        type="file"
        id={id}
        accept={accept}
        aria-invalid={isWrong || undefined}
        aria-describedby={isWrong ? 'edit-problem' : undefined}
        onChange={(e) => {
          const [file] = e.target.files
          e.target.value = '' // so that the same file can be chosen again
          if (file) onPick(file)
        }}
      />
    </label>
  )
}
