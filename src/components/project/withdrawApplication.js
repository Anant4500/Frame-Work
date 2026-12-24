import { supabase } from '../../lib/supabaseClient'

/**
 * Withdraws the signed-in person's pending application.
 * @returns {Promise<{ ok: boolean, message: string }>} what to tell them
 */
export async function withdrawApplication(applicationId) {
  try {
    const { data, error } = await supabase.rpc('withdraw_project_application', { p_application_id: applicationId })
    if (error) throw error
    return data?.success
      ? { ok: true, message: 'Application withdrawn' }
      : { ok: false, message: data?.error || 'Unable to withdraw this application.' }
  } catch (err) {
    console.error('Error withdrawing application:', err)
    return { ok: false, message: 'Unable to withdraw right now. Please try again.' }
  }
}
