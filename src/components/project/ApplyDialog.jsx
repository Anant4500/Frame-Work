import { SiteDialog } from '../site/SiteDialog'

const MOST_LETTERS = 500

/** The window for writing an application */
export function ApplyDialog({ roleName, projectTitle, message, error, sending, onMessageChange, onSubmit, onClose }) {
  return (
    <SiteDialog labelledBy="apply-title" onClose={onClose} locked={sending}>
      <form
        className="site-dialog-box project-apply"
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          if (!sending) onSubmit()
        }}
      >
        <button
          type="button"
          className="site-dialog-close"
          aria-label="Close application window"
          aria-disabled={sending}
          onClick={() => !sending && onClose()}
        >
          ×
        </button>
        <h2 id="apply-title">Apply as {roleName}</h2>
        <p className="project-dim">for {projectTitle}</p>
        <label htmlFor="apply-message">Your Message *</label>
        <textarea
          id="apply-message"
          data-focus-first
          required
          maxLength={MOST_LETTERS}
          placeholder="Tell the creator why you're a great fit for this role..."
          value={message}
          readOnly={sending}
          aria-invalid={Boolean(error)}
          aria-describedby="apply-error apply-count"
          onChange={(e) => onMessageChange(e.target.value)}
        />
        <div className="project-apply-under">
          <span id="apply-error" role="alert">{error}</span>
          <span id="apply-count">{message.length}/{MOST_LETTERS}</span>
        </div>
        <button type="submit" className="site-button" aria-disabled={sending}>
          {sending ? 'Submitting Application…' : 'Submit Application'}
        </button>
      </form>
    </SiteDialog>
  )
}
