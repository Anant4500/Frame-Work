import { SiteDialog } from '../site/SiteDialog'

/**
 * The message that came with an application
 * @param from - two short lines under the title: for which role and film, from where and when
 * @param links - more about the person
 * @param children - buttons for what to do with it
 */
export function MessageDialog({ title, from, message, links, onClose, children }) {
  return (
    <SiteDialog labelledBy="message-title" onClose={onClose}>
      <div className="site-dialog-box mine-message">
        <h2 id="message-title" tabIndex={-1} data-focus-first>{title}</h2>
        {from.map((line) => <p key={line} className="mine-message-from">{line}</p>)}
        <p className="mine-message-text">{message}</p>
        {links && <p className="mine-links">{links}</p>}
        {children}
        <button type="button" className="site-dialog-close" aria-label="Close" onClick={onClose}>×</button>
      </div>
    </SiteDialog>
  )
}
