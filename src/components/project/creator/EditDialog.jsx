import { useEffect, useRef, useState } from 'react'
import { SiteDialog } from '../../site/SiteDialog'
import { TabList } from '../../site/TabList'
import { saveDetails, saveRoles } from './creatorRequests'
import { DeleteDialog } from './DeleteDialog'
import { EditDetails } from './EditDetails'
import { addTypedTag, checkDraft, toDraft } from './editDraft'
import { EditFiles } from './EditFiles'
import { EditRoles } from './EditRoles'
import { EditStory } from './EditStory'

const PARTS = [
  { id: 'story', name: 'Story', Part: EditStory },
  { id: 'details', name: 'Details', Part: EditDetails },
  { id: 'files', name: 'Poster & Script', Part: EditFiles },
  { id: 'roles', name: 'Roles', Part: EditRoles },
]

const UNSAVED = 'You have changes that are not saved. Save them, or press Cancel to leave without them.'

/**
 * The whole project in four parts, over the whole window. Nothing changes until "Save Changes".
 * @param start - { part, field }: the part it opens at, and the field that gets the keyboard
 * @param onSaved - returns a promise; the window stays until the page shows what was saved
 * @param onPartlySaved - the project was saved but its roles were not; returns a promise
 */
export function EditDialog({ project, start, onSaved, onPartlySaved, onDeleted, onClose }) {
  const [firstDraft] = useState(() => toDraft(project))
  const [draft, setDraft] = useState(firstDraft)
  const [part, setPart] = useState(start.part)
  const [problem, setProblem] = useState(null) // { message, field }: what has to be put right, and where
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const bodyRef = useRef(null)
  const { Part } = PARTS.find(({ id }) => id === part)

  // The window opens with the keyboard on its close button; a button like "Add" on the page leads to a field
  useEffect(() => {
    if (start.field) document.getElementById(start.field)?.focus()
  }, [start.field])

  useEffect(() => {
    if (problem?.field) document.getElementById(problem.field)?.focus()
  }, [problem])

  const choosePart = (id) => {
    setPart(id)
    bodyRef.current.scrollTop = 0
  }

  const change = (values) => {
    setDraft((current) => ({ ...current, ...values }))
    setProblem(null)
  }

  const stop = (found) => {
    if (found.part) setPart(found.part)
    setProblem(found)
    setSaving(false)
  }

  const save = async (e) => {
    e.preventDefault()
    if (saving) return
    const typed = addTypedTag(draft) // a tag that was typed but not added yet counts too
    const found = checkDraft(typed.draft) || typed.problem
    if (found) {
      stop(found)
      return
    }
    setDraft(typed.draft)
    setProblem(null)
    setSaving(true)
    const details = await saveDetails(project, typed.draft)
    if (!details.ok) {
      stop({ message: details.message })
      return
    }
    const roles = await saveRoles(project, typed.draft)
    if (!roles.ok) {
      setDraft((current) => ({ ...current, posterFile: null, scriptFile: null })) // these are saved
      await onPartlySaved()
      stop({ part: 'roles', message: roles.message })
      return
    }
    await onSaved()
  }

  // Escape is easily pressed by accident, for example to close a list. Changes are only thrown away with Cancel or ×.
  const handleEscape = () => {
    if (draft === firstDraft) onClose()
    else setProblem({ message: UNSAVED })
  }

  const leave = () => !saving && onClose()

  return (
    <>
      <SiteDialog className="manage-edit" labelledBy="edit-heading" onClose={handleEscape} locked={saving}>
        <form noValidate onSubmit={save}>
          <header>
            <div>
              <h2 id="edit-heading">Edit Project</h2>
              <p>{project.title}</p>
            </div>
            <button
              type="button"
              className="site-dialog-close"
              aria-label="Close edit window"
              aria-disabled={saving}
              onClick={leave}
              data-focus-first
            >
              ×
            </button>
          </header>

          <div className="manage-edit-body" ref={bodyRef} inert={saving}>
            <TabList
              name="edit"
              label="Parts of the project"
              className="manage-parts"
              vertical
              tabs={PARTS}
              chosen={part}
              onChoose={choosePart}
              renderTab={({ name }) => name}
            />
            <div className="manage-form" id="edit-panel" role="tabpanel" aria-labelledby={`edit-tab-${part}`}>
              <Part project={project} draft={draft} problem={problem} onChange={change} onProblem={setProblem} />
            </div>
          </div>

          <footer>
            <button
              type="button"
              className="manage-link manage-delete"
              aria-disabled={saving}
              onClick={() => !saving && setDeleting(true)}
            >
              Delete Project
            </button>
            <p id="edit-problem" role="alert">{problem?.message}</p>
            <button type="button" className="site-button site-button--line" aria-disabled={saving} onClick={leave}>Cancel</button>
            <button type="submit" className="site-button" aria-disabled={saving}>{saving ? 'Saving…' : 'Save Changes'}</button>
          </footer>
        </form>
      </SiteDialog>
      {deleting && <DeleteDialog project={project} onDeleted={onDeleted} onClose={() => setDeleting(false)} />}
    </>
  )
}
