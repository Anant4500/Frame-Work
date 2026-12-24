import { supabase } from '../../lib/supabaseClient'
import { formatProjectStatus, getRoleOccupancy } from './projectRoleUtils'

/** The apply window stays open, so the visitor can try again */
const tryAgain = (message) => ({ outcome: 'try-again', message })
/** Applying is not possible any more; the page should show the latest state */
const tooLate = (message) => ({ outcome: 'too-late', message })

/**
 * Sends an application, after checking that the role is still open right now.
 * @returns {Promise<{ outcome: 'applied' | 'try-again' | 'too-late' | 'signed-out', message?: string }>}
 */
export async function applyToRole({ projectId, roleId, message }) {
  const text = message.trim()
  if (!text) return tryAgain('Please write a short message')
  try {
    const { data: auth, error: authError } = await supabase.auth.getSession()
    if (authError) throw authError
    if (!auth.session) return { outcome: 'signed-out' }

    const { data: role, error: roleError } = await supabase
      .from('project_roles')
      .select('id, positions_needed, positions_filled, project:projects(status)')
      .eq('id', roleId)
      .single()
    if (roleError || !role) {
      console.error('Error verifying role capacity:', roleError)
      return tryAgain('Unable to verify role availability. Please try again.')
    }
    if (role.project && formatProjectStatus(role.project.status) !== 'Open') {
      return tooLate('Applications are closed for this project.')
    }
    const { isFilled, isAvailable } = getRoleOccupancy(role)
    if (!isAvailable) return tryAgain('Role availability information is currently unavailable. Please try again.')
    if (isFilled) return tooLate('This role has already been filled.')

    const { error } = await supabase.from('applications').insert({
      project_id: projectId,
      project_role_id: roleId,
      applicant_id: auth.session.user.id,
      message: text,
      status: 'PENDING',
    })
    if (error?.code === '23505') return tooLate('You have already applied for this role.')
    if (error) throw error
    return { outcome: 'applied' }
  } catch (error) {
    console.error('Error submitting application:', error)
    return tryAgain('Failed to submit application. Please try again.')
  }
}
