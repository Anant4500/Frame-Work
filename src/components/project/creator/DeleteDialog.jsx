import { useState } from 'react'
import { deleteWarning } from './creatorPage'
import { deleteProject } from './creatorRequests'
import { QuestionDialog } from './QuestionDialog'

export function DeleteDialog({ project, onDeleted, onClose }) {
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')

  const handleDelete = async () => {
    setDeleting(true)
    setError('')
    const result = await deleteProject(project)
    if (result.ok) {
      onDeleted()
      return
    }
    setDeleting(false)
    setError(result.message)
  }

  return (
    <QuestionDialog
      title={`Delete ${project.title}?`}
      text={deleteWarning(project)}
      error={error}
      no="Keep Project"
      yes={deleting ? 'Deleting…' : 'Delete Project'}
      busy={deleting}
      danger
      onNo={onClose}
      onYes={handleDelete}
    />
  )
}
