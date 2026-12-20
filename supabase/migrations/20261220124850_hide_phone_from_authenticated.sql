-- Migration: hide_phone_from_authenticated
-- Phone privacy, part 2 of 2.
--
-- WARNING: run this only AFTER the frontend that calls get_my_profile() is live.
-- Older frontends load the profile with select('*'), which this blocks, so nobody could sign in.
--
-- Stops signed-in users reading other people's profiles.phone. They read their own through
-- get_my_profile(), and can still update it because UPDATE privileges are untouched.
-- Any column added to public.profiles later stays unreadable to clients until it is granted here.

BEGIN;

REVOKE SELECT ON public.profiles FROM authenticated;
GRANT SELECT (
  id, name, role, bio, location, experience_level, availability,
  profile_photo_url, resume_url, created_at, updated_at
) ON public.profiles TO authenticated;

-- Undo everything above if phone is still readable, or if users could not load their own profile.
DO $$
BEGIN
  IF has_column_privilege('authenticated', 'public.profiles', 'phone', 'SELECT') THEN
    RAISE EXCEPTION 'authenticated can still read profiles.phone; nothing was changed';
  END IF;
  IF NOT has_function_privilege('authenticated', 'public.get_my_profile()', 'EXECUTE') THEN
    RAISE EXCEPTION 'authenticated cannot call get_my_profile(); run part 1 first';
  END IF;
END $$;

COMMIT;
