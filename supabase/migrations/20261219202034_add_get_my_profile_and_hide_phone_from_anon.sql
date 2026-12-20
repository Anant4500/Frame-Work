-- Migration: add_get_my_profile_and_hide_phone_from_anon
-- Phone privacy, part 1 of 2. Safe to run at any time, before the matching frontend is deployed.
-- 1. Adds get_my_profile(), which returns only the signed-in caller's own row (including phone).
-- 2. Stops logged-out visitors reading profiles.phone.
--
-- RLS is row-level and public profiles must stay visible, so phone is protected with column privileges.
-- Any column added to public.profiles later stays unreadable to anon until it is granted here.

BEGIN;

CREATE OR REPLACE FUNCTION public.get_my_profile()
RETURNS SETOF public.profiles
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
STABLE
AS $$
  SELECT p.* FROM public.profiles p WHERE p.id = auth.uid();
$$;

REVOKE ALL ON FUNCTION public.get_my_profile() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_profile() TO authenticated, service_role;

REVOKE SELECT ON public.profiles FROM anon;
GRANT SELECT (
  id, name, role, bio, location, experience_level, availability,
  profile_photo_url, resume_url, created_at, updated_at
) ON public.profiles TO anon;

-- Undo everything above if phone is somehow still readable.
DO $$
BEGIN
  IF has_column_privilege('anon', 'public.profiles', 'phone', 'SELECT') THEN
    RAISE EXCEPTION 'anon can still read profiles.phone; nothing was changed';
  END IF;
END $$;

-- Make the API pick up the new function immediately.
NOTIFY pgrst, 'reload schema';

COMMIT;
