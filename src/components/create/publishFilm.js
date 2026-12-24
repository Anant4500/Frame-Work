import { supabase } from '../../lib/supabaseClient'
import { attempt, posterAddress, POSTERS, Refusal, removeFile, SCRIPTS, uploadPoster, uploadScript } from '../project/projectFiles'
import { toNewRoles, toNewRow } from './filmDraft'

async function createProject(row) {
  const { data, error } = await supabase.from('projects').insert(row).select('id').single()
  if (error) throw error
  return data.id
}

/** @returns whether the project is really gone */
async function takeBack(projectId, creatorId) {
  try {
    const { data, error } = await supabase
      .from('projects')
      .delete()
      .eq('id', projectId)
      .eq('creator_id', creatorId)
      .select('id')
    if (error) throw error
    return data.length > 0
  } catch (error) {
    console.warn('Could not take back a project without roles:', error)
    return false
  }
}

async function createRoles(film, projectId, creatorId) {
  const { error } = await supabase.from('project_roles').insert(toNewRoles(film, projectId))
  if (!error) return
  console.error('Error saving the roles of a new project:', error)
  throw new Refusal(await takeBack(projectId, creatorId)
    ? 'We couldn’t save the roles, so your project was not published. Please try again.'
    : 'We couldn’t finish publishing. Please look at My Projects before you try again.')
}

/**
 * Publishes the film: its files, the project, then its roles. When one of them fails, what was already stored is removed.
 * @returns {Promise<{ ok: true } | { ok: false, message: string }>}
 */
export function publishFilm(film) {
  return attempt(async () => {
    const { data } = await supabase.auth.getSession()
    const creatorId = data.session?.user.id
    if (!creatorId) {
      throw new Refusal('You are no longer logged in. Log in again in a new tab, then press Publish Project here.')
    }
    const row = toNewRow(film, creatorId)
    let poster = null
    let script = null
    try {
      if (film.posterFile) {
        poster = await uploadPoster(creatorId, film.posterFile, 'We couldn’t upload your poster. Please try again.')
        row.poster_url = posterAddress(poster)
      }
      if (film.scriptFile) {
        script = await uploadScript(creatorId, film.scriptFile, 'We couldn’t upload your script. Please try again.')
        row.script_url = script
      }
      const projectId = await createProject(row)
      await createRoles(film, projectId, creatorId)
    } catch (error) {
      await Promise.all([removeFile(POSTERS, poster), removeFile(SCRIPTS, script)])
      throw error
    }
  }, 'We couldn’t publish your project. Please try again.')
}
