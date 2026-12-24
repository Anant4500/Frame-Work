import { supabase } from '../../lib/supabaseClient'
import { toFilms, toOwnApplication } from './minePage'

const FILM_FIELDS = 'id, title, poster_url, status, created_at, roles:project_roles(id, role, positions_needed, positions_filled)'

const APPLICATION_FIELDS = `
  id, project_id, project_role_id, applicant_id, status, message, created_at,
  project:projects!inner(creator_id),
  role:project_roles(role),
  applicant:profiles(id, name, profile_photo_url, location, resume_url)
`

const OWN_APPLICATION_FIELDS = `
  id, project_id, status, message, created_at,
  role:project_roles(role),
  project:projects(id, title, poster_url, location, status, creator_id, creator:profiles(id, name))
`

/** The films this person created, newest first. When the applications cannot be loaded, the films are still worth showing. */
export async function fetchFilms(userId) {
  const [projects, applications] = await Promise.all([
    supabase.from('projects').select(FILM_FIELDS).eq('creator_id', userId).order('created_at', { ascending: false }),
    supabase.from('applications').select(APPLICATION_FIELDS).eq('project.creator_id', userId),
  ])
  if (projects.error) throw projects.error
  if (applications.error) console.error('Error loading applications:', applications.error)
  return toFilms(projects.data || [], applications.error ? null : applications.data || [])
}

/** What this person applied for on other people's films */
export async function fetchOwnApplications(userId) {
  const { data, error } = await supabase.from('applications').select(OWN_APPLICATION_FIELDS).eq('applicant_id', userId)
  if (error) throw error
  return (data || []).map(toOwnApplication)
}
