import { SiteDialog } from '../site/SiteDialog'

/** Before somebody goes to another page with changes that are not saved */
export function LeaveDialog({ text, saving, onStay, onLeave, onSave }) {
  return (
    <SiteDialog role="alertdialog" labelledBy="me-leave-title" describedBy="me-leave-text" locked={saving} onClose={onStay}>
      <div className="site-dialog-box me-leave">
        <button type="button" className="site-dialog-close" aria-label="Stay on this page" disabled={saving} onClick={onStay}>×</button>
        <h2 id="me-leave-title">Save your changes first?</h2>
        <p id="me-leave-text">{text}. If you leave now, that is lost.</p>
        <div>
          <button type="button" className="site-button" aria-disabled={saving || undefined} onClick={onSave} data-focus-first>
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
          <button type="button" className="site-button site-button--line" disabled={saving} onClick={onLeave}>Leave Without Saving</button>
        </div>
      </div>
    </SiteDialog>
  )
}
