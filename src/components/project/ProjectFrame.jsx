import { TabList } from '../site/TabList'
import '../chat/chat.css' // before the frame's own styles, which make the chat smaller
import './manage.css'

/**
 * The page of a project for the people who work on it: its name on top, a menu on the left, and beside it the chosen page
 * @param top - what stands in the line above
 * @param tabs - the pages, objects with an id and a name
 */
export function ProjectFrame({ top, label, tabs, tab, onChoose, children }) {
  return (
    <main className="manage" data-tab={tab}>
      <div className="manage-trail">{top}</div>
      <div className="manage-work">
        <TabList
          name="manage"
          label={label}
          className="manage-menu"
          vertical
          tabs={tabs}
          chosen={tab}
          onChoose={onChoose}
          renderTab={({ name }) => name}
        />
        <div className="manage-panel" id="manage-panel" role="tabpanel" aria-labelledby={`manage-tab-${tab}`}>
          {children}
        </div>
      </div>
    </main>
  )
}

/** Grey stand-ins in the same places, while the project loads */
export function ProjectFrameWaiting() {
  return (
    <main className="manage" role="status" aria-label="Loading your project">
      <div className="manage-trail" aria-hidden="true"><span className="mine-waiting" /></div>
      <div className="manage-work" aria-hidden="true">
        <div className="manage-menu" />
        <div className="manage-panel"><div className="manage-waiting"><span className="mine-waiting" /><span className="mine-waiting" /><span className="mine-waiting" /></div></div>
      </div>
    </main>
  )
}
