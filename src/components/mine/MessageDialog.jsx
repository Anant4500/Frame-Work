import { SiteDialog } from '../site/SiteDialog'

/**
 * The message that went with one of your applications
 * @param from - two short lines under the title: for which film and when
 */
export function MessageDialog({ title, from, message, onClose }) {
  return (
    <SiteDialog labelledBy="message-title" onClose={onClose}>
      <div className="site-dialog-box mine-message">
        <h2 id="message-title" tabIndex={-1} data-focus-first>{title}</h2>
        {from.map((line) => <p key={line} className="mine-message-from">{line}</p>)}
        <p className="mine-message-text">{message}</p>
        <button type="button" className="site-dialog-close" aria-label="Close" onClick={onClose}>×</button>
      </div>
    </SiteDialog>
  )
}
