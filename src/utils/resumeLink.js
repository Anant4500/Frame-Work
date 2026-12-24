import { supabase } from '../lib/supabaseClient'

const RESUME_LINK_SECONDS = 120

/** A private link to somebody's resume that works for a short while, or null. Older profiles hold a whole address instead of a path. */
export async function createResumeLink(resumeUrl) {
  const path = resumeUrl.split('/resumes/').pop().split('?')[0]
  try {
    const { data, error } = await supabase.storage.from('resumes').createSignedUrl(path, RESUME_LINK_SECONDS)
    if (error) throw error
    return data.signedUrl
  } catch (error) {
    console.error('Error opening a resume:', error)
    return null
  }
}
