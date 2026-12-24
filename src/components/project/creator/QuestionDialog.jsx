import { SiteDialog } from '../../site/SiteDialog'
import './QuestionDialog.css'

/**
 * A question with two answers. The safe one, on the left, has the keyboard first.
 * @param busy - while the yes is being carried out
 * @param danger - a yes that cannot be undone gets a red button
 */
export function QuestionDialog({ title, text, error, no, yes, busy, danger, onNo, onYes }) {
  return (
    <SiteDialog role="alertdialog" labelledBy="question-title" describedBy="question-text" onClose={onNo} locked={busy}>
      <div className="site-dialog-box manage-question">
        <h2 id="question-title">{title}</h2>
        <p id="question-text">{text}</p>
        <p className="manage-problem" role="alert">{error}</p>
        <div className="manage-answers">
          <button
            type="button"
            className="site-button site-button--line"
            data-focus-first
            aria-disabled={busy}
            onClick={() => !busy && onNo()}
          >
            {no}
          </button>
          <button
            type="button"
            className={danger ? 'site-button manage-danger' : 'site-button'}
            aria-disabled={busy}
            onClick={() => !busy && onYes()}
          >
            {yes}
          </button>
        </div>
      </div>
    </SiteDialog>
  )
}
