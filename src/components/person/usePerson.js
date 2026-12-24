import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { fetchCreatorFilms, fetchSkills } from '../me/profileRequests'
import { isProfileId, toPerson, toPublicCredits, toPublicFilm } from './personPage'

/** @returns the person, or null when there is nobody with this id */
async function fetchPerson(id) {
  if (!isProfileId(id)) return null
  // The columns are named one by one: a phone number must never be asked for here
  const { data, error } = await supabase
    .from('profiles')
    .select('id, name, role, bio, location, experience_level, availability, profile_photo_url')
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  return data && toPerson(data)
}

async function fetchFilms({ id, role }) {
  if (role === 'creator') return (await fetchCreatorFilms(id)).map(toPublicFilm)
  // Applications are private; this function of the database only tells which films somebody was accepted for
  const { data, error } = await supabase.rpc('get_public_profile_credits', { p_profile_id: id })
  if (error) throw error
  return toPublicCredits(data || [])
}

/** The parts that may fail while the rest of the page is fine: null means that they could not be loaded */
const PARTS = {
  skills: async ({ id }) => (await fetchSkills(id))?.sort((a, b) => a.localeCompare(b)) ?? null,
  films: fetchFilms,
}

async function fetchPart(name, person) {
  try {
    return await PARTS[name](person)
  } catch (error) {
    console.error(`Error loading the ${name} of a profile:`, error)
    return null
  }
}

/** Everything on somebody's public profile. Use it with a key: another person starts afresh. */
export function usePerson(id) {
  const [state, setState] = useState({ status: 'loading' }) // 'loading' | 'ready' | 'missing' | 'error'
  const [retrying, setRetrying] = useState(null) // the part that is being loaded again

  const load = useCallback(async () => {
    setState({ status: 'loading' })
    try {
      const person = await fetchPerson(id)
      if (!person) {
        setState({ status: 'missing' })
        return
      }
      const [skills, films] = await Promise.all([fetchPart('skills', person), fetchPart('films', person)])
      setState({ status: 'ready', person, skills, films })
    } catch (error) {
      console.error('Error loading a profile:', error)
      setState({ status: 'error' })
    }
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  const retry = async (name) => {
    if (retrying) return
    setRetrying(name)
    const part = await fetchPart(name, state.person)
    setState((prev) => ({ ...prev, [name]: part }))
    setRetrying(null)
  }

  return { ...state, reload: load, retry, retrying }
}
