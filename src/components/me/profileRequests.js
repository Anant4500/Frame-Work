// Everything your profile asks the database to do. The database checks each of these again by itself.
import { supabase } from '../../lib/supabaseClient'
import { parseOwnedAvatarPath, parseOwnedResumePath, validateAvatarFile } from '../../utils/profileHelpers'
import { shrinkPicture } from '../../utils/shrinkPicture'
import { joinedFilms } from '../mine/minePage'
import { fetchOwnApplications } from '../mine/myRequests'
import { attempt, removeFile, uploadFile } from '../project/projectFiles'
import { toCredit, toOwnFilm } from './profilePage'

const PHOTOS = 'avatars'
const RESUMES = 'resumes'

/** The largest a profile photo is ever shown: on the cards of Meet the talent */
const PHOTO_FRAME = { width: 800, height: 1000, longest: 1600 }

/** The films of a creator as the database has them, newest first */
export async function fetchCreatorFilms(creatorId) {
  const { data, error } = await supabase
    .from('projects')
    .select('id, title, poster_url, location, status, roles:project_roles(id, role, positions_needed, positions_filled)')
    .eq('creator_id', creatorId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data || []
}

/** The films for your profile: a creator's own, or the ones a collaborator is on the team of */
export async function fetchProfileFilms(user) {
  if (user.role === 'creator') return (await fetchCreatorFilms(user.id)).map(toOwnFilm)
  return joinedFilms(await fetchOwnApplications(user.id)).map(toCredit)
}

async function uploadPhoto(userId, file) {
  const picture = await shrinkPicture(file, PHOTO_FRAME)
  const { ext } = validateAvatarFile(picture)
  return uploadFile(PHOTOS, `${userId}/${Date.now()}_avatar.${ext}`, picture, 'We couldn’t upload your photo. Please try again.')
}

function uploadResume(userId, file) {
  // Some systems don't say what kind of file it is, and the storage only takes PDFs
  const resume = file.type === 'application/pdf' ? file : new File([file], file.name, { type: 'application/pdf' })
  return uploadFile(RESUMES, `${userId}/${Date.now()}_resume.pdf`, resume, 'We couldn’t upload your resume. Please try again.')
}

/** Columns of the database for the fields that are saved as they are */
const COLUMNS = {
  name: 'name',
  experience: 'experience_level',
  location: 'location',
  availability: 'availability',
  bio: 'bio',
  phone: 'phone',
}

/** Saves everything except the skills, and only then removes the files that were replaced */
async function saveDetails(user, profile, fields) {
  const row = {}
  for (const field of fields) if (COLUMNS[field]) row[COLUMNS[field]] = profile[field].trim() || null
  let photo = null
  let resume = null
  try {
    if (fields.includes('photo')) {
      photo = await uploadPhoto(user.id, profile.photo)
      row.profile_photo_url = supabase.storage.from(PHOTOS).getPublicUrl(photo).data.publicUrl
    }
    if (fields.includes('resume')) {
      resume = await uploadResume(user.id, profile.resume)
      row.resume_url = resume
    }
    // Only the id comes back: nobody can read a phone number through this table
    const { error } = await supabase.from('profiles').update(row).eq('id', user.id).select('id').single()
    if (error) throw error
  } catch (error) {
    await Promise.all([removeFile(PHOTOS, photo), removeFile(RESUMES, resume)])
    throw error
  }
  await Promise.all([
    photo && removeFile(PHOTOS, parseOwnedAvatarPath(user.avatar, user.id)),
    resume && removeFile(RESUMES, parseOwnedResumePath(user.resumeUrl, user.id)),
  ])
  return row
}

/** The account in the browser, brought up to date with the row that was saved */
function toUserChanges(row) {
  const names = {
    name: 'name',
    phone: 'phone',
    location: 'location',
    bio: 'bio',
    experience_level: 'experienceLevel',
    availability: 'availability',
    resume_url: 'resumeUrl',
    profile_photo_url: 'avatar',
  }
  return Object.fromEntries(Object.entries(row).map(([column, value]) => [names[column], value || '']))
}

/** Adds the new skills first: when something goes wrong halfway, nobody has lost any */
async function saveSkills(userId, before, after) {
  const added = after.filter((skill) => !before.includes(skill))
  const removed = before.filter((skill) => !after.includes(skill))
  const { data, error } = await supabase.from('skills').select('id, name').in('name', [...added, ...removed])
  if (error) throw error
  const idOf = (skill) => data.find(({ name }) => name === skill)?.id
  const missing = added.find((skill) => !idOf(skill))
  if (missing) throw new Error(`There is no skill called ${missing}`)

  if (added.length > 0) {
    const rows = added.map((skill) => ({ user_id: userId, skill_id: idOf(skill) }))
    const { error: addError } = await supabase
      .from('user_skills')
      .upsert(rows, { onConflict: 'user_id,skill_id', ignoreDuplicates: true })
    if (addError) throw addError
  }
  const removedIds = removed.map(idOf).filter(Boolean)
  if (removedIds.length > 0) {
    const { error: removeError } = await supabase
      .from('user_skills')
      .delete()
      .eq('user_id', userId)
      .in('skill_id', removedIds)
    if (removeError) throw removeError
  }
}

/** Somebody's skills as the database has them now, or null */
export async function fetchSkills(userId) {
  const { data, error } = await supabase.from('user_skills').select('skill_id, skills(name)').eq('user_id', userId)
  if (error) {
    console.warn('Could not read the skills:', error)
    return null
  }
  return data.map((row) => row.skills?.name).filter(Boolean)
}

/**
 * Saves the fields that were changed.
 * @param profile - with the changes in it
 * @returns `user`: what is different now in the account; `left`: the fields that are still not saved; `message`: why
 */
export async function saveProfile(user, profile, fields) {
  const details = fields.filter((field) => field !== 'skills')
  const changes = {}
  if (details.length > 0) {
    const saved = await attempt(() => saveDetails(user, profile, details), 'We couldn’t save your profile. Please try again.')
    if (!saved.ok) return { user: changes, left: fields, message: saved.message }
    Object.assign(changes, toUserChanges(saved.value))
  }
  if (!fields.includes('skills')) return { user: changes, left: [] }

  const saved = await attempt(() => saveSkills(user.id, user.skills, profile.skills), details.length > 0
    ? 'Everything else is saved, but not your skills. Please try again.'
    : 'We couldn’t save your skills. Please try again.')
  // Also after a failure: some may have been added before it
  const skills = await fetchSkills(user.id).catch(() => null)
  if (skills || saved.ok) changes.skills = skills || profile.skills
  return { user: changes, left: saved.ok ? [] : ['skills'], message: saved.ok ? undefined : saved.message }
}
