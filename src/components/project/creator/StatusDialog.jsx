import { useState } from 'react'
import { SiteDialog } from '../../site/SiteDialog'
import { CANONICAL_PROJECT_STATUSES } from '../projectRoleUtils'
import { saveStatus } from './creatorRequests'
import { RadioRows } from './RadioRows'
import './QuestionDialog.css'

const OPTIONS = CANONICAL_PROJECT_STATUSES.map(({ value, label, description }) => ({ value, name: label, text: description }))

const NOTICES = {
  closing: {
    title: 'Recruitment will be closed',
    text: 'New applications will no longer be accepted. Existing applications, team members and roles stay as they are.',
  },
  reopening: {
    title: 'Recruitment will reopen',
    text: 'Collaborators will be able to send new applications for open roles.',
  },
}

/** Choosing where the project stands. Only "Open" accepts applications. */
export function StatusDialog({ project, onSaved, onClose }) {
  const current = CANONICAL_PROJECT_STATUSES.find((status) => status.shortLabel === project.status)?.value
  const [chosen, setChosen] = useState(current)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const closing = current === 'OPEN' && chosen !== 'OPEN'
  const reopening = current !== 'OPEN' && chosen === 'OPEN'
  const notice = closing ? NOTICES.closing : reopening ? NOTICES.reopening : null

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (saving || chosen === current) return
    setSaving(true)
    setError('')
    const result = await saveStatus(project, chosen)
    if (result.ok) {
      onSaved(result.value)
      return
    }
    setSaving(false)
    setError(result.message)
  }

  return (
    <SiteDialog labelledBy="status-title" onClose={onClose} locked={saving}>
      <form className="site-dialog-box manage-status" onSubmit={handleSubmit}>
        <button
          type="button"
          className="site-dialog-close"
          aria-label="Close status window"
          aria-disabled={saving}
          onClick={() => !saving && onClose()}
        >
          ×
        </button>
        <h2 id="status-title">Update Project Status</h2>
        <RadioRows
          name="project-status"
          label="Project status"
          options={OPTIONS}
          value={chosen}
          onChange={(value) => !saving && setChosen(value)}
          renderEnd={({ value }) => value === current && <em>Current</em>}
        />
        <div role="status">
          {notice && <p className="manage-notice"><b>{notice.title}</b>{notice.text}</p>}
        </div>
        <p className="manage-problem" role="alert">{error}</p>
        <div className="manage-answers">
          <button
            type="button"
            className="site-button site-button--line"
            aria-disabled={saving}
            onClick={() => !saving && onClose()}
          >
            Cancel
          </button>
          <button type="submit" className="site-button" disabled={chosen === current} aria-disabled={saving}>
            {saving ? 'Saving…' : closing ? 'Confirm & Close Recruitment' : 'Save Status'}
          </button>
        </div>
      </form>
    </SiteDialog>
  )
}
