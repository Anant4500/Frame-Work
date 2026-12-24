// Everything the creator's page asks the database to do. The database checks each of these again by itself.
import { supabase } from '../../../lib/supabaseClient'
import { attempt, posterAddress, POSTERS, Refusal, removeFile, SCRIPTS, uploadPoster, uploadScript } from '../projectFiles'
import { posterStoragePath, roleChanges, toProjectRow } from './editDraft'

async function requireCreator(project, refusal) {
  const { data } = await supabase.auth.getSession()
  if (!data.session || data.session.user.id !== project.creator_id) throw new Refusal(refusal)
}

// ---------- applications ----------

const DECISIONS = {
  accept: {
    request: 'accept_project_application',
    refused: 'This role is already filled.',
    failed: 'We couldn’t accept this application. Please try again.',
  },
  reject: {
    request: 'reject_project_application',
    refused: 'This application can no longer be rejected.',
    failed: 'We couldn’t reject this application. Please try again.',
  },
}

/** @param decision - 'accept' | 'reject' */
export function decideApplication(applicationId, decision) {
  const { request, refused, failed } = DECISIONS[decision]
  return attempt(async () => {
    const { data, error } = await supabase.rpc(request, { p_application_id: applicationId })
    if (error) throw error
    if (data && !data.success) throw new Refusal(data.error || refused)
  }, failed)
}

// ---------- the project ----------

/** @returns the saved status, as the database writes it */
export function saveStatus(project, status) {
  return attempt(async () => {
    await requireCreator(project, 'Authentication required. Only the project creator can update the project status.')
    const { data, error } = await supabase
      .from('projects')
      .update({ status })
      .eq('id', project.id)
      .eq('creator_id', project.creator_id)
      .select('status')
      .single()
    if (error) throw error
    return data.status
  }, 'Failed to update project status. Please try again.')
}

/** Saves everything of the draft except its roles, and only then removes the files that were replaced */
export function saveDetails(project, draft) {
  return attempt(async () => {
    await requireCreator(project, 'Authentication required. You can only edit projects you created.')
    const row = toProjectRow(draft, project)
    let poster = null
    let script = null
    try {
      if (draft.posterFile) {
        poster = await uploadPoster(project.creator_id, draft.posterFile,
          'Could not upload the new poster. Your current poster has not been changed.')
        row.poster_url = posterAddress(poster)
      }
      if (draft.scriptFile) {
        script = await uploadScript(project.creator_id, draft.scriptFile,
          'Unable to upload the new script. Your existing project was not changed.')
        row.script_url = script
      }
      const { error } = await supabase
        .from('projects')
        .update(row)
        .eq('id', project.id)
        .eq('creator_id', project.creator_id)
        .select('id')
        .single()
      if (error) throw error
    } catch (error) {
      await Promise.all([removeFile(POSTERS, poster), removeFile(SCRIPTS, script)])
      throw error
    }
    await Promise.all([
      poster && removeFile(POSTERS, posterStoragePath(project.poster_url, project.creator_id)),
      script && removeFile(SCRIPTS, project.script_url),
    ])
  }, 'Unable to update project. Your existing poster and script were not changed.')
}

export function saveRoles(project, draft) {
  const { removed, changed, added } = roleChanges(draft, project)
  const roles = () => supabase.from('project_roles')
  const toRow = (role) => ({ positions_needed: role.needed, experience_level: role.level || null })

  return attempt(async () => {
    if (removed.length > 0) {
      const { error } = await roles().delete().eq('project_id', project.id).in('id', removed)
      if (error) throw error
    }
    const updates = await Promise.all(
      changed.map((role) => roles().update(toRow(role)).eq('id', role.id).eq('project_id', project.id)),
    )
    const failed = updates.find(({ error }) => error)
    if (failed) throw failed.error
    if (added.length > 0) {
      const rows = added.map((role) => ({ project_id: project.id, role: role.name, positions_filled: 0, ...toRow(role) }))
      const { error } = await roles().insert(rows)
      if (error) throw error
    }
  }, 'Everything else is saved, but the roles could not be updated. Please check them and save again.')
}

/** Deletes the project; the database removes its roles, applications and chat with it. Then its files go too. */
export function deleteProject(project) {
  return attempt(async () => {
    await requireCreator(project, 'Authentication required. You can only delete projects you created.')
    const { data, error } = await supabase
      .from('projects')
      .delete()
      .eq('id', project.id)
      .eq('creator_id', project.creator_id)
      .select('id')
    if (error) throw error
    if (data.length === 0) throw new Error('No project was deleted')
    await Promise.all([
      removeFile(POSTERS, posterStoragePath(project.poster_url, project.creator_id)),
      removeFile(SCRIPTS, project.script_url),
    ])
  }, 'We couldn’t delete the project. Please try again.')
}
