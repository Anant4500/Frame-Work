import { useEffect, useState } from 'react'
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

/**
 * The whole project in four parts. Nothing changes until "Save Changes".
 * @param start - { part, field }: the part it opens at, and the field that gets the keyboard
 * @param onUnsaved - told whether there are changes that would be lost
 * @param onSaved - returns a promise; the form stays until the page shows what was saved
 * @param onPartlySaved - the project was saved but its roles were not; returns a promise
 */
export function EditProject({ project, start, onUnsaved, onSaved, onPartlySaved, onDeleted, onCancel }) {
  const [firstDraft] = useState(() => toDraft(project))
  const [draft, setDraft] = useState(firstDraft)
  const [part, setPart] = useState(start.part)
  const [problem, setProblem] = useState(null) // { message, field }: what has to be put right, and where
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const { Part } = PARTS.find(({ id }) => id === part)

  const hasChanges = draft !== firstDraft

  // A button like "Add" or "Manage Roles" leads right to what it is about
  useEffect(() => {
    if (start.focus) document.getElementById(start.field || `edit-tab-${start.part}`)?.focus({ preventScroll: !start.field })
  }, [start])

  useEffect(() => {
    onUnsaved(hasChanges)
    return () => onUnsaved(false)
  }, [hasChanges, onUnsaved])

  useEffect(() => {
    if (problem?.field) document.getElementById(problem.field)?.focus()
  }, [problem])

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

  return (
    <form className="manage-edit" noValidate aria-label="Edit Project" onSubmit={save}>
      <TabList
        name="edit"
        label="Parts of the project"
        className="manage-pick"
        tabs={PARTS}
        chosen={part}
        onChoose={setPart}
        renderTab={({ name }) => name}
      />
      <div className="manage-form" id="edit-panel" role="tabpanel" aria-labelledby={`edit-tab-${part}`} inert={saving}>
        <Part project={project} draft={draft} problem={problem} onChange={change} onProblem={setProblem} />
      </div>
      <footer>
        <button type="button" className="manage-link manage-delete" aria-disabled={saving} onClick={() => !saving && setDeleting(true)}>
          Delete Project
        </button>
        <p id="edit-problem" role="alert">{problem?.message}</p>
        <button type="button" className="site-button site-button--line" aria-disabled={saving} onClick={() => !saving && onCancel()}>Cancel</button>
        <button type="submit" className="site-button" aria-disabled={saving}>{saving ? 'Saving…' : 'Save Changes'}</button>
      </footer>
      {deleting && <DeleteDialog project={project} onDeleted={onDeleted} onClose={() => setDeleting(false)} />}
    </form>
  )
}
