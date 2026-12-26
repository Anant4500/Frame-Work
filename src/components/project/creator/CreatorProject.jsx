import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useLeaveGuard } from '../../../hooks/useLeaveGuard'
import { useScriptReader } from '../../../hooks/useScriptReader'
import { openWhenReady } from '../../../utils/openWhenReady'
import { createResumeLink } from '../../../utils/resumeLink'
import { shortRole, upperFirst } from '../../home/cardText'
import { PdfReader } from '../../site/PdfReader'
import SiteFooter from '../../site/SiteFooter'
import { TabList } from '../../site/TabList'
import { useNote } from '../../site/useNote'
import { formatProjectStatus } from '../projectRoleUtils'
import { AcceptDialog } from './AcceptDialog'
import { Applications } from './Applications'
import { ChatRoom } from './ChatRoom'
import { afterDecision, rivalsFor, statusText, tabFrom, TABS } from './creatorPage'
import { decideApplication } from './creatorRequests'
import { EditProject } from './EditProject'
import { Overview } from './Overview'
import { QuestionDialog } from './QuestionDialog'
import { Roles } from './Roles'
import { StatusDialog } from './StatusDialog'
import '../../../pages/TeamChatPage.css' // before this page's own styles, which make the chat smaller
import './CreatorProject.css'

const FIRST_FILTER = { status: 'pending', role: '' }
const NO_FILTER = { status: 'all', role: '' }

/** For when the button that had the keyboard disappears: the title of the list takes over */
const focusTitle = () => document.getElementById('manage-title')?.focus({ preventScroll: true })

/**
 * A project as its creator sees it: a menu on the left, and beside it one of four pages.
 * The address holds the chosen one ("?tab=roles"); "?edit=true" opens Edit too.
 * @param data - what useProject returned, once the project is ready
 */
export default function CreatorProject({ data }) {
  const { project, setProject, reload, applicationsLoading, applicationsError, reloadApplications, scriptLink } = data
  const { key: visit, state: visitState } = useLocation()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [note, say] = useNote()
  const reader = useScriptReader(data, say)
  const [filter, setFilter] = useState(FIRST_FILTER)
  const [deciding, setDeciding] = useState(null) // { id, decision } while an application is being accepted or rejected
  const [decisions, setDecisions] = useState(0)
  const [asking, setAsking] = useState(null) // { application, rivals } when it would take the last place of its role
  const [choosingStatus, setChoosingStatus] = useState(false)
  const [editStart, setEditStart] = useState({ part: 'story' }) // where Edit opens, and the tab to go back to
  const [unsaved, setUnsaved] = useState(false)
  const [leaving, setLeaving] = useState(null) // { go }: what somebody wants to do although changes are not saved

  const tab = searchParams.get('edit') === 'true' ? 'edit' : tabFrom(searchParams.get('tab')) || 'overview'
  const loading = applicationsLoading && !project.applicants

  const show = (id) => {
    const next = new URLSearchParams(searchParams)
    next.delete('edit')
    next.set('tab', id)
    setSearchParams(next, { replace: true, state: { ownVisit: true } })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  /** Does something that ends Edit, after asking when changes would be lost */
  const leaveEdit = (go) => (unsaved ? setLeaving({ go }) : go())

  const openTab = (id) => {
    if (id === tab) return
    if (id === 'edit') setEditStart({ part: 'story', back: tab })
    leaveEdit(() => show(id))
  }

  /** For the buttons on the other pages that lead to one part of Edit, or to one field in it */
  const edit = (part, field) => {
    setEditStart({ part, field, back: tab, focus: true })
    show('edit')
  }

  /** The form with the button that was used is gone, so the menu gets the keyboard */
  const closeEdit = () => {
    const back = editStart.back || 'overview'
    show(back)
    document.getElementById(`manage-tab-${back}`).focus({ preventScroll: true })
  }

  useLeaveGuard(unsaved, useCallback((address) => setLeaving({ go: () => navigate(address) }), [navigate]))

  // A notification about this same project was opened: there is something new to see
  const lastVisit = useRef(visit)
  useEffect(() => {
    if (lastVisit.current === visit) return
    lastVisit.current = visit
    if (visitState?.ownVisit) return
    setFilter(FIRST_FILTER)
    reload({ quiet: true })
  }, [visit, visitState, reload])

  // Accepting or rejecting takes away the button that was used
  useEffect(() => {
    if (decisions > 0 && document.activeElement === document.body) focusTitle()
  }, [decisions])

  const decide = async (application, decision) => {
    if (deciding) return
    setDeciding({ id: application.id, decision })
    const result = await decideApplication(application.id, decision)
    setAsking(null)
    if (result.ok) {
      const name = upperFirst(application.name)
      say(decision === 'accept' ? `${name} is now your ${shortRole(application.role)}.` : `You turned down ${name}.`)
      setProject((prev) => (prev?.applicants ? afterDecision(prev, application, decision) : prev))
      setDecisions((n) => n + 1)
      await reloadApplications()
    } else {
      say(result.message)
      await reload({ quiet: true })
    }
    setDeciding(null)
  }

  const accept = (application) => {
    if (deciding) return
    const rivals = rivalsFor(project, application)
    if (rivals.length > 0) setAsking({ application, rivals })
    else decide(application, 'accept')
  }

  const showAll = () => {
    setFilter(NO_FILTER)
    focusTitle()
  }

  const retry = () => {
    reloadApplications()
    focusTitle()
  }

  const openResume = async (application) => {
    const opened = await openWhenReady(() => createResumeLink(application.resumeUrl))
    if (!opened) say('We couldn’t open the resume. Please try again.')
  }

  const handleStatusSaved = (rawStatus) => {
    const status = formatProjectStatus(rawStatus)
    setProject((prev) => prev && { ...prev, status })
    setChoosingStatus(false)
    say(`Project status updated to ${status}.`)
  }

  const handleSaved = async () => {
    const shown = await reload({ quiet: true })
    closeEdit()
    say(shown ? 'Project & roles updated successfully!' : 'Your changes are saved. Refresh the page to see them.')
  }

  const reviewRole = (role) => {
    setFilter({ status: 'pending', role })
    const title = document.getElementById('manage-title')
    title.focus({ preventScroll: true })
    title.scrollIntoView({ block: 'nearest' })
  }

  return (
    <>
      <main className="manage" data-tab={tab}>
        <div className="manage-trail">
          <nav aria-label="Breadcrumb">
            <ol>
              <li><Link to="/my-projects">My Projects</Link></li>
              <li aria-current="page"><h1 title={project.title}>{project.title}</h1></li>
            </ol>
          </nav>
          <button type="button" className="manage-state" data-status={project.status} aria-label={`${project.status}. Change Status`} onClick={() => setChoosingStatus(true)}>
            <span>{project.status}<span className="manage-long">{statusText(project).slice(project.status.length)}</span></span>
            <span className="manage-long">Change Status</span>
          </button>
        </div>

        <div className="manage-work">
          <TabList
            name="manage"
            label="Manage this project"
            className="manage-menu"
            vertical
            tabs={TABS}
            chosen={tab}
            onChoose={openTab}
            renderTab={({ name }) => name}
          />
          <div className="manage-panel" id="manage-panel" role="tabpanel" aria-labelledby={`manage-tab-${tab}`}>
            {tab === 'overview' && <Overview project={project} hasLink={Boolean(scriptLink?.url)} reader={reader} onEdit={edit} />}
            {tab === 'roles' && (
              <div className="manage-both">
                <Roles project={project} failed={applicationsError} onManage={() => edit('roles')} onReview={reviewRole} />
                <Applications
                  project={project}
                  failed={applicationsError}
                  loading={loading}
                  filter={filter}
                  deciding={deciding}
                  onFilter={setFilter}
                  onShowAll={showAll}
                  onAccept={accept}
                  onReject={(application) => decide(application, 'reject')}
                  onResume={openResume}
                  onRetry={retry}
                />
              </div>
            )}
            {tab === 'chat' && <ChatRoom projectId={project.id} userId={project.creator_id} />}
            {tab === 'edit' && (
              <EditProject
                project={project}
                start={editStart}
                onUnsaved={setUnsaved}
                onSaved={handleSaved}
                onPartlySaved={() => reload({ quiet: true })}
                onDeleted={() => navigate('/my-projects', { replace: true, state: { note: 'Project deleted.' } })}
                onCancel={closeEdit}
              />
            )}
          </div>
        </div>
      </main>
      {tab !== 'chat' && <SiteFooter to="/my-projects" label="My Projects" />}

      {asking && (
        <AcceptDialog
          application={asking.application}
          rivals={asking.rivals}
          accepting={Boolean(deciding)}
          onAccept={() => decide(asking.application, 'accept')}
          onClose={() => setAsking(null)}
        />
      )}
      {choosingStatus && (
        <StatusDialog project={project} onSaved={handleStatusSaved} onClose={() => setChoosingStatus(false)} />
      )}
      {leaving && (
        <QuestionDialog
          title="Leave without saving?"
          text="You have changes that are not saved. If you leave now, they are lost."
          no="Keep Editing"
          yes="Leave Without Saving"
          onNo={() => setLeaving(null)}
          onYes={() => {
            setLeaving(null)
            leaving.go()
          }}
        />
      )}
      {reader.url && (
        <PdfReader title="Script Preview" url={reader.url} onOpenInTab={reader.openInTab} onClose={reader.close} />
      )}

      <div className="site-note" role="status">{note && <p>{note}</p>}</div>
    </>
  )
}

/** Grey stand-ins in the same places, while the project loads */
export function CreatorProjectWaiting() {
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
