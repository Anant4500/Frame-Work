import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useScriptReader } from '../../../hooks/useScriptReader'
import { openWhenReady } from '../../../utils/openWhenReady'
import { createResumeLink } from '../../../utils/resumeLink'
import { PdfReader } from '../../site/PdfReader'
import { TabList } from '../../site/TabList'
import { useNote } from '../../site/useNote'
import { ProjectHero } from '../ProjectHero'
import { formatProjectStatus } from '../projectRoleUtils'
import { AcceptDialog } from './AcceptDialog'
import { ApplicationsTab } from './ApplicationsTab'
import { afterDecision, manageTabs, rivalsFor, tabFrom } from './creatorPage'
import { decideApplication } from './creatorRequests'
import { EditDialog } from './EditDialog'
import { OverviewTab } from './OverviewTab'
import { RolesTab } from './RolesTab'
import { StatusDialog } from './StatusDialog'
import { TeamTab } from './TeamTab'
import './CreatorProject.css'

const TRAIL = [['/my-projects', 'My Projects']]
const FIRST_FILTER = { status: 'pending', role: '' }
const NO_FILTER = { status: 'all', role: '' }

/** For when the button that had the keyboard disappears: the title of the tab takes over */
const focusTitle = () => document.getElementById('manage-title')?.focus({ preventScroll: true })

/**
 * A project as its creator sees it: the poster, and under it four tabs to manage everything.
 * The address holds the chosen tab ("?tab=team") and can open the edit window ("?edit=true").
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
  const [edited, setEdited] = useState(null) // { part, field }: where the edit window opens
  const panelRef = useRef(null)

  const tabInAddress = tabFrom(searchParams.get('tab'))
  const tab = tabInAddress || 'overview'
  const editing = edited || (searchParams.get('edit') === 'true' ? { part: 'story' } : null)
  const loading = applicationsLoading && !project.applicants

  const changeAddress = (change, state) => {
    const next = new URLSearchParams(searchParams)
    change(next)
    setSearchParams(next, { replace: true, state: { ...state, ownVisit: true } })
  }

  /** @param moveFocus - for buttons that disappear together with their tab: the new tab's title takes the keyboard */
  const openTab = (id, moveFocus) => {
    if (id === 'applications') setFilter((current) => ({ ...current, role: '' }))
    changeAddress((params) => params.set('tab', id), { moveFocus })
  }

  const reviewRole = (role) => {
    openTab('applications', true)
    setFilter({ status: 'pending', role })
  }

  // Choosing a tab, or arriving with one in the address, brings it right under the top of the window
  const lastVisit = useRef(null)
  useEffect(() => {
    if (lastVisit.current === visit) return
    const arriving = lastVisit.current === null
    lastVisit.current = visit
    if (!tabInAddress) return
    panelRef.current.scrollIntoView({ behavior: arriving ? 'instant' : 'auto' })
    if (arriving) return
    if (visitState?.moveFocus) focusTitle()
    if (!visitState?.ownVisit) {
      // A notification about this same project was opened: there is something new to see
      setFilter(FIRST_FILTER)
      reload({ quiet: true })
    }
  }, [visit, visitState, tabInAddress, reload])

  // Accepting or rejecting takes away the button that was used
  useEffect(() => {
    if (decisions > 0 && document.activeElement === document.body) focusTitle()
  }, [decisions])

  const closeEdit = () => {
    setEdited(null)
    if (searchParams.has('edit')) changeAddress((params) => params.delete('edit'))
  }

  const decide = async (application, decision) => {
    if (deciding) return
    setDeciding({ id: application.id, decision })
    const result = await decideApplication(application.id, decision)
    setAsking(null)
    if (result.ok) {
      say(decision === 'accept' ? 'Applicant accepted!' : 'Application rejected.')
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

  const edit = (part, field) => setEdited({ part, field })

  return (
    <>
      <main>
        <ProjectHero project={project} trail={TRAIL} credit={false}>
          <button type="button" className="site-button" aria-label="Edit Project" onClick={() => edit('story')}>
            Edit<span className="manage-long">&nbsp;Project</span>
          </button>
          <button
            type="button"
            className="site-button site-button--line"
            aria-label="Update Status"
            onClick={() => setChoosingStatus(true)}
          >
            <span className="manage-long">Update&nbsp;</span>Status
          </button>
          <Link to={`/project/${project.id}/team-chat`} className="site-button site-button--line">Team Chat</Link>
        </ProjectHero>

        <TabList
          name="manage"
          label="Manage this project"
          className="manage-tabs"
          tabs={manageTabs(project, { failed: applicationsError, loading })}
          chosen={tab}
          onChoose={openTab}
          renderTab={({ name, about, hot }) => (
            <>
              <b>{name}</b>
              <span className={hot ? 'is-hot' : undefined}>{about}</span>
            </>
          )}
        />

        <div className="manage-panel" id="manage-panel" role="tabpanel" aria-labelledby={`manage-tab-${tab}`} ref={panelRef}>
          {tab === 'overview' && <OverviewTab project={project} link={scriptLink?.url} reader={reader} onEdit={edit} />}
          {tab === 'roles' && (
            <RolesTab
              project={project}
              failed={applicationsError}
              onManage={() => edit('roles')}
              onReview={reviewRole}
            />
          )}
          {tab === 'applications' && (
            <ApplicationsTab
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
          )}
          {tab === 'team' && (
            <TeamTab
              project={project}
              failed={applicationsError}
              loading={loading}
              onReview={reviewRole}
              onSeeApplications={() => openTab('applications', true)}
              onRetry={retry}
            />
          )}
        </div>
      </main>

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
      {editing && (
        <EditDialog
          project={project}
          start={editing}
          onSaved={handleSaved}
          onPartlySaved={() => reload({ quiet: true })}
          onDeleted={() => navigate('/my-projects', { replace: true, state: { note: 'Project deleted.' } })}
          onClose={closeEdit}
        />
      )}
      {reader.url && (
        <PdfReader title="Script Preview" url={reader.url} onOpenInTab={reader.openInTab} onClose={reader.close} />
      )}

      <div className="site-note" role="status">{note && <p>{note}</p>}</div>
    </>
  )
}
