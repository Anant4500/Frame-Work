/**
 * Stays at the bottom of the window for as long as there are changes that are not saved
 * @param text - what was changed
 * @param failure - why it could not be saved
 */
export function SaveBar({ text, failure, saving, onCancel, onSave }) {
  return (
    <section className="me-save" aria-label="Unsaved changes">
      {/* Two elements, so that a failure is read out at once and the rest when there is time */}
      <div id="me-save-note">
        <p role="status">{!failure && text}</p>
        <p role="alert">{failure}</p>
      </div>
      <div>
        <button type="button" className="site-button site-button--line" aria-disabled={saving || undefined} onClick={() => !saving && onCancel()}>
          Cancel
        </button>
        <button type="button" className="site-button site-button--dark" aria-disabled={saving || undefined} onClick={onSave}>
          {saving ? 'Saving…' : 'Save Changes'}
        </button>
      </div>
    </section>
  )
}
