import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useScriptReader } from '../../hooks/useScriptReader'
import { PdfReader } from '../site/PdfReader'
import { useNote } from '../site/useNote'
import { ApplyDialog } from './ApplyDialog'
import { applyToRole } from './applyToRole'
import { ProjectAbout, ProjectFacts } from './ProjectAbout'
import { ProjectRoles } from './ProjectRoles'
import { ProjectScript } from './ProjectScript'
import { scriptPanel, visitorStatus } from './projectPage'

/**
 * A project as people see it who don't work on it: poster, story, details, the roles they can apply for, and the script.
 * @param data - what useProject returned, once the project is ready
 */
export default function VisitorProject({ data, user }) {
  const { project, applicationsError, applicationsLoading, reload, reloadApplications, scriptLink, getScriptUrl } = data
  const navigate = useNavigate()
  const location = useLocation()
  const [applyingTo, setApplyingTo] = useState(null) // the role whose apply window is open
  const [message, setMessage] = useState('')
  const [applyError, setApplyError] = useState('')
  const [sending, setSending] = useState(false)
  const [note, say] = useNote()
  const reader = useScriptReader(data, say)
  const [finishedRole, setFinishedRole] = useState(null) // { id } of the role just applied for or withdrawn from
  const windowOpenRef = useRef(false)

  const status = applicationsError ? null : visitorStatus(project, user?.id)
  const onTeam = status === 'accepted'
  const panel = scriptPanel(project, status, Boolean(scriptLink))

  useEffect(() => {
    windowOpenRef.current = Boolean(applyingTo)
  }, [applyingTo])

  // Applying or withdrawing takes away the button that had the keyboard; its row takes over
  useEffect(() => {
    if (finishedRole && document.activeElement === document.body) {
      document.getElementById(`role-${finishedRole.id}`)?.focus({ preventScroll: true })
    }
  }, [finishedRole])

  // The team comes here for the open roles, and others with a link to the chat, which they may not read
  useEffect(() => {
    if (/[?&]view=film/.test(location.search)) {
      document.getElementById('roles')?.scrollIntoView()
      document.getElementById('roles-title')?.focus({ preventScroll: true })
    }
    if (/[?&]tab=chat/.test(location.search)) say('Only the project’s team can read its chat.')
    // Only on arrival
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const goToLogin = () => {
    navigate('/login', { state: { from: `${location.pathname}${location.search}${location.hash}` } })
  }

  const openApply = (role) => {
    if (!user) {
      goToLogin()
      return
    }
    setApplyError('')
    setApplyingTo(role)
  }

  const submitApplication = async () => {
    const role = applyingTo
    setSending(true)
    setApplyError('')
    const result = await applyToRole({ projectId: project.id, roleId: role.id, message })
    setSending(false)
    if (result.outcome === 'signed-out') {
      goToLogin()
      return
    }
    if (result.outcome === 'try-again') {
      if (windowOpenRef.current) setApplyError(result.message)
      else say(result.message)
      return
    }
    setApplyingTo(null)
    if (result.outcome === 'too-late') {
      say(result.message)
      await reload({ quiet: true })
    } else {
      setMessage('')
      say(`Applied for ${role.name} successfully!`)
      // Applying can also open the script to them
      await Promise.all([reloadApplications(), getScriptUrl(true)])
    }
    setFinishedRole({ id: role.id })
  }

  const handleWithdrawFinished = async (result, roleId) => {
    say(result.message)
    // Also after a refusal: the creator may have just accepted or rejected it
    await Promise.all([reloadApplications(), getScriptUrl(true)])
    setFinishedRole({ id: roleId })
  }

  const retry = () => (applicationsError ? reloadApplications() : reload({ quiet: true }))

  return (
    <>
      <main className="manage">
        <div className="project-film">
          <ProjectAbout project={project}>
            {onTeam && <Link to={`/project/${project.id}`} className="site-underlined">Back to your team’s page</Link>}
          </ProjectAbout>
          <ProjectRoles
            project={project}
            userId={user?.id}
            applicationsError={applicationsError}
            retrying={applicationsLoading}
            onRetry={retry}
            onApply={openApply}
            onWithdrawFinished={handleWithdrawFinished}
          />
          <ProjectFacts project={project} />
          <ProjectScript panel={panel} link={scriptLink?.url} reader={reader} />
        </div>
      </main>

      {applyingTo && (
        <ApplyDialog
          roleName={applyingTo.name}
          projectTitle={project.title}
          message={message}
          error={applyError}
          sending={sending}
          onMessageChange={(text) => {
            setMessage(text)
            setApplyError('')
          }}
          onSubmit={submitApplication}
          onClose={() => setApplyingTo(null)}
        />
      )}
      {reader.url && (
        <PdfReader title="Script Preview" url={reader.url} onOpenInTab={reader.openInTab} onClose={reader.close} />
      )}

      <div className="site-note" role="status">{note && <p>{note}</p>}</div>
    </>
  )
}
