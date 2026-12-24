import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { formatProjectStatus } from '../components/project/projectRoleUtils'
import { toApplicant } from '../components/project/toApplicant'

const PROJECT_FIELDS = `
  id, creator_id, title, logline, description, genre, status, location, format,
  shoot_start_date, shoot_end_date, language, budget_min, budget_max, target, budget, timeline,
  poster_url, script_url, script_visibility, tags,
  creator:profiles(id, name, role, profile_photo_url, location),
  roles:project_roles(id, project_id, role, positions_needed, positions_filled, experience_level)
`

// The database only returns the visitor's own applications, or all of them to the project's creator
const APPLICATION_FIELDS = `
  id, project_id, project_role_id, applicant_id, message, status, created_at,
  applicant:profiles(id, name, profile_photo_url, location, resume_url),
  role:project_roles(role)
`

const SCRIPT_LINK_SECONDS = 15 * 60
const NOT_FOUND_CODES = ['PGRST116', '22P02', '22003'] // no such row, or an address that is not a project number

function toProject(data, applicants) {
  return {
    id: data.id,
    title: data.title || 'Untitled Project',
    logline: data.logline || '',
    description: data.description || '',
    genre: data.genre || '',
    location: data.location || 'Remote',
    format: data.format || null,
    shoot_start_date: data.shoot_start_date || null,
    shoot_end_date: data.shoot_end_date || null,
    language: data.language || null,
    budget_min: data.budget_min != null ? Number(data.budget_min) : null,
    budget_max: data.budget_max != null ? Number(data.budget_max) : null,
    target: data.target || null,
    tags: Array.isArray(data.tags) ? data.tags : [],
    budget: data.budget,
    timeline: data.timeline,
    status: formatProjectStatus(data.status),
    poster_url: data.poster_url,
    script_url: data.script_url || null,
    script_visibility: data.script_visibility || 'ACCEPTED_TEAM',
    creator_id: data.creator_id,
    creator: data.creator
      ? {
          id: data.creator.id,
          name: data.creator.name || 'Creator',
          role: data.creator.role === 'CREATOR' ? 'Director' : data.creator.role || 'Creator',
          avatar: data.creator.profile_photo_url || null,
          location: data.creator.location || data.location,
        }
      : null,
    rawRoles: data.roles ? [...data.roles].sort((a, b) => a.id - b.id) : [], // always in the order they were added
    applicants, // null when they could not be loaded
  }
}

async function loadApplicants(projectId) {
  const { data, error } = await supabase.from('applications').select(APPLICATION_FIELDS).eq('project_id', projectId).order('id')
  if (error) throw error
  return (data || []).map(toApplicant)
}

/** A private link to the script that works for 15 minutes, or null when this visitor may not read it */
async function createScriptLink(path) {
  if (!path) return null
  try {
    const { data, error } = await supabase.storage.from('scripts').createSignedUrl(path, SCRIPT_LINK_SECONDS)
    if (error || !data?.signedUrl) return null
    return { url: data.signedUrl, expiresAt: Date.now() + SCRIPT_LINK_SECONDS * 1000 }
  } catch {
    return null
  }
}

/** Still good for at least another minute */
export const isScriptLinkFresh = (link) => Boolean(link) && Date.now() < link.expiresAt - 60 * 1000

/**
 * Loads one project with its roles, creator, the applications this visitor may see, and the script link.
 * Shared by the visitor's page and the creator's page.
 */
export function useProject(id) {
  const [status, setStatus] = useState('loading') // 'loading' | 'ready' | 'missing' | 'error'
  const [project, setProject] = useState(null)
  const [scriptLink, setScriptLink] = useState(null)
  const [applicationsLoading, setApplicationsLoading] = useState(false)
  const [applicationsError, setApplicationsError] = useState(false)

  const reloadApplications = useCallback(async () => {
    setApplicationsLoading(true)
    try {
      const applicants = await loadApplicants(id)
      setProject((prev) => (prev ? { ...prev, applicants } : prev))
      setApplicationsError(false)
    } catch (error) {
      console.error('Error fetching applications for project:', error)
      setProject((prev) => (prev ? { ...prev, applicants: null } : prev))
      setApplicationsError(true)
    } finally {
      setApplicationsLoading(false)
    }
  }, [id])

  /**
   * @param quiet - keep showing the page while it reloads, also when that fails
   * @returns whether the page now shows what is in the database
   */
  const reload = useCallback(async ({ quiet = false } = {}) => {
    if (!quiet) setStatus('loading')
    const applicantsRequest = loadApplicants(id).then((list) => ({ list }), (error) => ({ list: null, error }))
    try {
      const { data, error } = await supabase.from('projects').select(PROJECT_FIELDS).eq('id', id).single()
      if (error && !NOT_FOUND_CODES.includes(error.code)) throw error
      if (error || !data) {
        setProject(null)
        setStatus('missing')
        return true
      }
      const [applicants, link] = await Promise.all([applicantsRequest, createScriptLink(data.script_url)])
      if (applicants.error) console.error('Error fetching applications for project:', applicants.error)
      setApplicationsError(Boolean(applicants.error))
      setScriptLink(link)
      setProject(toProject(data, applicants.list))
      setStatus('ready')
      return true
    } catch (error) {
      console.error('Error fetching project detail:', error)
      if (!quiet) {
        setProject(null)
        setStatus('error')
      }
      return false
    }
  }, [id])

  useEffect(() => {
    reload()
  }, [reload])

  const scriptPath = project?.script_url

  /** The current link while it still works, otherwise a new one. `renew` asks again anyway, after access may have changed. */
  const getScriptUrl = useCallback(async (renew = false) => {
    if (!renew && isScriptLinkFresh(scriptLink)) return scriptLink.url
    const link = await createScriptLink(scriptPath)
    setScriptLink(link)
    return link?.url || null
  }, [scriptPath, scriptLink])

  return {
    status,
    project,
    setProject,
    reload,
    applicationsLoading,
    applicationsError,
    reloadApplications,
    scriptLink,
    getScriptUrl,
  }
}
