// Requests that create or change a project share this: how they fail, and how its poster and script are stored.
// Your profile uses the first half too.
import { supabase } from '../../lib/supabaseClient'
import { shrinkPicture } from '../../utils/shrinkPicture'

export const POSTERS = 'project-posters'
export const SCRIPTS = 'scripts'

/** An error with a message that is meant for the creator */
export class Refusal extends Error {}

/**
 * Runs a request and never throws.
 * @param fallback - what to tell the creator when something unexpected goes wrong
 * @returns {Promise<{ ok: true, value: any } | { ok: false, message: string }>}
 */
export async function attempt(request, fallback) {
  try {
    return { ok: true, value: await request() }
  } catch (error) {
    console.error(fallback, error)
    return { ok: false, message: error instanceof Refusal ? error.message : fallback }
  }
}

/** A file that stays behind does no harm, so this never stops what it is part of */
export async function removeFile(bucket, path) {
  if (!path) return
  try {
    const { error } = await supabase.storage.from(bucket).remove([path])
    if (error) throw error
  } catch (error) {
    console.warn(`Could not remove a file from ${bucket}:`, error)
  }
}

/** @param refusal - what to tell the person when it fails */
export async function uploadFile(bucket, path, file, refusal) {
  const { error } = await supabase.storage.from(bucket).upload(path, file, { cacheControl: '3600', upsert: false })
  if (error) {
    console.error(`Error uploading to ${bucket}:`, error)
    throw new Refusal(refusal)
  }
  return path
}

/**
 * Stores a lighter copy of the poster
 * @param refusal - what to tell the creator when it fails
 * @returns where it is stored; see posterAddress
 */
export async function uploadPoster(creatorId, file, refusal) {
  const picture = await shrinkPicture(file)
  const ending = picture.name.split('.').pop().toLowerCase()
  const name = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${ending}`
  return uploadFile(POSTERS, `${creatorId}/${name}`, picture, refusal)
}

export const posterAddress = (path) => supabase.storage.from(POSTERS).getPublicUrl(path).data.publicUrl

export function uploadScript(creatorId, file, refusal) {
  const name = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
  // Some systems don't say what kind of file it is, and the storage only takes PDFs
  const script = file.type ? file : new File([file], file.name, { type: 'application/pdf' })
  return uploadFile(SCRIPTS, `${creatorId}/${name}`, script, refusal)
}
