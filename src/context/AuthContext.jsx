import { useState, useEffect, useCallback, useRef } from 'react'
import { supabase } from '../lib/supabaseClient'
import { AuthContext } from './authContextDef'

const toRole = (dbRole) => (dbRole === 'CREATOR' ? 'creator' : 'collaborator')
const toDbRole = (role) => (role === 'creator' ? 'CREATOR' : 'COLLABORATOR')

/** Where the link in the email that confirms an account leads */
const confirmedPage = () => `${window.location.origin}/profile`

/**
 * The skills somebody picked while registering wait in their account until they log in for the first time.
 * When something goes wrong they stay there, for the next time.
 */
async function savePendingSkills(account) {
  const pending = account.user_metadata?.pending_skills
  if (!Array.isArray(pending) || pending.length === 0) return
  const names = [...new Set(pending.filter((name) => typeof name === 'string').map((name) => name.trim()).filter(Boolean))]

  try {
    if (names.length > 0) {
      const { data: skills, error } = await supabase.from('skills').select('id, name').in('name', names)
      if (error) throw error
      const found = new Set(skills.map((skill) => skill.name.toLowerCase()))
      const unknown = names.filter((name) => !found.has(name.toLowerCase()))
      if (unknown.length > 0) throw new Error(`There are no skills called ${unknown.join(', ')}`)

      const rows = skills.map((skill) => ({ user_id: account.id, skill_id: skill.id }))
      const { error: saveError } = await supabase
        .from('user_skills')
        .upsert(rows, { onConflict: 'user_id,skill_id', ignoreDuplicates: true })
      if (saveError) throw saveError
    }
    const { error: clearError } = await supabase.auth.updateUser({ data: { pending_skills: null } })
    if (clearError) throw clearError
  } catch (error) {
    console.error('Error saving the skills picked while registering:', error)
  }
}

async function fetchSkillNames(userId) {
  const { data, error } = await supabase.from('user_skills').select('skill_id, skills(name)').eq('user_id', userId)
  if (error) throw error
  return data.map((row) => row.skills?.name).filter(Boolean)
}

/** Whoever is logged in, from their row of the database */
const toUser = (profile, account, skills) => ({
  id: profile.id,
  name: profile.name,
  email: account.email || '',
  phone: profile.phone || '',
  role: toRole(profile.role),
  avatar: profile.profile_photo_url || null,
  bio: profile.bio || '',
  location: profile.location || '',
  experienceLevel: profile.experience_level || '',
  availability: profile.availability || '',
  resumeUrl: profile.resume_url || '',
  createdAt: profile.created_at || null,
  skills,
})

// A reset link signs the user in before they choose a new password. Remember that across
// reloads, so the link can't be used as a normal login.
const RECOVERY_KEY = 'framework-password-recovery'

function readRecoveryFlag() {
  try {
    return localStorage.getItem(RECOVERY_KEY) === '1'
  } catch {
    return false
  }
}

function writeRecoveryFlag(active) {
  try {
    if (active) localStorage.setItem(RECOVERY_KEY, '1')
    else localStorage.removeItem(RECOVERY_KEY)
  } catch {
    // Storage unavailable: the in-memory state still applies to this page
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  // 'loading' | 'authenticated' | 'unauthenticated' | 'profile-error' | 'profile-missing'
  const [authStatus, setAuthStatus] = useState('loading')
  const [passwordRecovery, setPasswordRecovery] = useState(readRecoveryFlag)

  const startedRef = useRef(false)
  const sessionRef = useRef(null)
  const shownIdRef = useRef(null) // whose account the pages show right now
  const loadingRef = useRef(null) // { userId, promise } while a profile is on its way
  const latestLoadRef = useRef(0) // an answer to anything but the latest question is too late

  const updatePasswordRecovery = useCallback((active) => {
    writeRecoveryFlag(active)
    setPasswordRecovery(active)
  }, [])

  /** Nobody is logged in, or not any more */
  const forgetUser = useCallback(() => {
    latestLoadRef.current++
    loadingRef.current = null
    sessionRef.current = null
    shownIdRef.current = null
    setUser(null)
    setAuthStatus('unauthenticated')
  }, [])

  /** Loads the profile of whoever is logged in. Asked for twice at once, as after a login, it only loads once. */
  const loadUser = useCallback((session) => {
    const account = session.user
    sessionRef.current = session
    if (loadingRef.current?.userId === account.id) return loadingRef.current.promise

    const thisLoad = ++latestLoadRef.current
    const isLate = () => thisLoad !== latestLoadRef.current

    const load = async () => {
      try {
        // The RPC is the only way to read `phone`: clients have no SELECT privilege on that column of public.profiles
        const { data: profile, error } = await supabase.rpc('get_my_profile').eq('id', account.id).maybeSingle()
        if (error) throw error
        if (isLate()) return
        if (!profile) {
          console.warn('Profile row missing for authenticated user:', account.id)
          shownIdRef.current = null
          setUser(null)
          setAuthStatus('profile-missing')
          return
        }
        await savePendingSkills(account)
        const skills = await fetchSkillNames(account.id).catch((error) => {
          if (shownIdRef.current === account.id) throw error // the ones that are shown already are better than none
          console.warn('Error loading the skills:', error)
          return []
        })
        if (isLate()) return
        shownIdRef.current = account.id
        setUser(toUser(profile, account, skills))
        setAuthStatus('authenticated')
      } catch (error) {
        if (isLate()) return
        console.error('Error loading the account:', error)
        // Supabase announces the login again whenever the tab comes back to the front. A laptop that has just woken up
        // may not be online yet; somebody who is already here must not lose the page they are working on.
        if (shownIdRef.current === account.id) return
        setUser(null)
        setAuthStatus('profile-error')
      } finally {
        if (!isLate()) loadingRef.current = null
      }
    }

    const promise = load()
    loadingRef.current = { userId: account.id, promise }
    return promise
  }, [])

  // ── Who is logged in when the page opens, and every change after that ──
  useEffect(() => {
    if (!startedRef.current) {
      startedRef.current = true

      const restoreSession = async () => {
        try {
          const { data: { session }, error } = await supabase.auth.getSession()
          if (error) throw error // perhaps only offline: the login stays in the browser, and so does what a reset link may do
          if (session?.user) {
            await loadUser(session)
            return
          }
          updatePasswordRecovery(false)
        } catch (error) {
          console.error('Session restore error:', error)
        }
        forgetUser()
      }

      restoreSession()
    }

    // Always subscribed again (React runs effects twice in development)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        updatePasswordRecovery(false)
        forgetUser()
        return
      }
      if (event === 'PASSWORD_RECOVERY') updatePasswordRecovery(true)
      if (!session?.user) return
      // A new token can also be the first sign of a login that could not be restored when the page opened
      const isShown = shownIdRef.current === session.user.id
      if (event === 'SIGNED_IN' || event === 'PASSWORD_RECOVERY' || !isShown) loadUser(session)
      else sessionRef.current = session
    })
    return () => subscription.unsubscribe()
  }, [loadUser, forgetUser, updatePasswordRecovery])

  /** Returns once the profile has been loaded too */
  const login = useCallback(async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    updatePasswordRecovery(false)
    await loadUser(data.session)
  }, [loadUser, updatePasswordRecovery])

  /** The profile row is created by the database (handle_new_user) */
  const register = useCallback(async (email, password, profileData, selectedSkills) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: confirmedPage(),
        data: {
          name: profileData.name,
          phone: profileData.phone || null,
          role: toDbRole(profileData.role),
          bio: profileData.bio || null,
          location: profileData.location || null,
          experience_level: profileData.experience_level || null,
          availability: profileData.availability || null,
          pending_skills: selectedSkills || [],
        },
      },
    })
    if (error) throw error
    if (!data.user) throw new Error('Registration failed: no user returned')

    // For an email that already has an account, Supabase reports success but creates nothing and
    // sends no email. The only sign is a user without any identities.
    if (data.user.identities?.length === 0) throw new Error('User already registered')

    if (!data.session) return { needsEmailConfirmation: true }
    await loadUser(data.session)
    return { needsEmailConfirmation: false }
  }, [loadUser])

  /** Sends the email that confirms an account once more. Supabase says nothing when there is no such account. */
  const resendConfirmation = useCallback(async (email) => {
    const { error } = await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: confirmedPage() } })
    if (error) throw error
  }, [])

  /** @returns whether it worked */
  const logout = useCallback(async () => {
    latestLoadRef.current++
    loadingRef.current = null
    const { error } = await supabase.auth.signOut()
    if (error) {
      console.error('Logout error:', error)
      return false
    }
    forgetUser()
    return true
  }, [forgetUser])

  /** After 'profile-error' or 'profile-missing' */
  const retryProfile = useCallback(async () => {
    const session = sessionRef.current
    if (!session) {
      forgetUser()
      return
    }
    setAuthStatus('loading')
    loadingRef.current = null
    await loadUser(session)
  }, [loadUser, forgetUser])

  /** For what was just saved, so that it shows everywhere without loading it again */
  const updateUser = useCallback((updates) => {
    setUser((prev) => (prev ? { ...prev, ...updates } : prev))
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        authStatus,
        loading: authStatus === 'loading',
        passwordRecovery,
        login,
        logout,
        register,
        resendConfirmation,
        updateUser,
        retryProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
