import { SiteDialog } from './SiteDialog'
import './PdfReader.css'

/**
 * A PDF over the whole window. Many phones cannot show one inside a page, so it can also open by itself.
 * @param onOpenInTab - for a click on that link, in case the address no longer works by then
 */
export function PdfReader({ title, url, onOpenInTab, onClose }) {
  return (
    <SiteDialog className="site-reader" labelledBy="reader-title" onClose={onClose}>
      <header>
        <h2 id="reader-title">{title}</h2>
        <a href={url} target="_blank" rel="noopener noreferrer" className="site-underlined" onClick={onOpenInTab}>
          Open in new tab
        </a>
        <button type="button" className="site-button site-button--line" onClick={onClose} data-focus-first>Close</button>
      </header>
      <iframe src={url} title={title} />
    </SiteDialog>
  )
}
