-- Tightens script access and application handling. Safe to re-run; no table data is changed.

-- 1. A project only grants access to scripts stored in its own creator's folder.
--    Otherwise pointing a project's script_url at someone else's file would open that file.
CREATE OR REPLACE FUNCTION public.can_access_project_script(p_object_name text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_folder text;
BEGIN
  IF p_object_name IS NULL OR p_object_name = '' THEN
    RETURN false;
  END IF;

  v_folder := (string_to_array(p_object_name, '/'))[1];

  -- The owner of the storage folder is always allowed
  IF auth.uid() IS NOT NULL AND auth.uid()::text = v_folder THEN
    RETURN true;
  END IF;

  RETURN EXISTS (
    SELECT 1
    FROM public.projects p
    WHERE p.script_url = p_object_name
      AND p.creator_id::text = v_folder
      AND (
        p.script_visibility = 'PUBLIC'
        OR EXISTS (
          SELECT 1
          FROM public.applications a
          WHERE a.project_id = p.id
            AND a.applicant_id = auth.uid()
            AND (
              UPPER(a.status) = 'ACCEPTED'
              OR (p.script_visibility = 'APPLICANTS' AND UPPER(a.status) = 'PENDING')
            )
            AND p.script_visibility IN ('APPLICANTS', 'ACCEPTED_TEAM')
        )
      )
  );
END;
$function$;

-- 2. Only a pending application can be accepted, so accepting twice (a double click or two
--    open tabs) no longer uses up a second position on the role.
CREATE OR REPLACE FUNCTION public.accept_project_application(p_application_id bigint)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_caller_id uuid := auth.uid();
  v_creator_id uuid;
  v_project_role_id bigint;
  v_status text;
  v_positions_needed int;
  v_accepted_count int;
  v_filled boolean := false;
BEGIN
  IF v_caller_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Not authenticated');
  END IF;

  SELECT a.project_role_id, p.creator_id
  INTO v_project_role_id, v_creator_id
  FROM public.applications a
  JOIN public.projects p ON p.id = a.project_id
  WHERE a.id = p_application_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Application not found');
  END IF;

  IF v_caller_id != v_creator_id THEN
    RETURN jsonb_build_object('success', false, 'error', 'You are not the creator of this project');
  END IF;

  -- Lock the role before the application, so simultaneous accepts queue up instead of deadlocking
  IF v_project_role_id IS NOT NULL THEN
    SELECT positions_needed INTO v_positions_needed
    FROM public.project_roles
    WHERE id = v_project_role_id
    FOR UPDATE;
    v_positions_needed := COALESCE(v_positions_needed, 1);
  END IF;

  -- Read the status only after any other accept or reject has finished
  SELECT status INTO v_status
  FROM public.applications
  WHERE id = p_application_id
  FOR UPDATE;

  IF UPPER(COALESCE(v_status, '')) != 'PENDING' THEN
    RETURN jsonb_build_object('success', false, 'error',
      CASE UPPER(COALESCE(v_status, ''))
        WHEN 'ACCEPTED' THEN 'Application has already been accepted'
        WHEN 'REJECTED' THEN 'Application has already been rejected'
        ELSE 'Application cannot be accepted in its current state'
      END);
  END IF;

  IF v_project_role_id IS NOT NULL THEN
    SELECT COUNT(*) INTO v_accepted_count
    FROM public.applications
    WHERE project_role_id = v_project_role_id AND status = 'ACCEPTED';

    IF v_accepted_count >= v_positions_needed THEN
      RETURN jsonb_build_object('success', false, 'error', 'This role is already filled.');
    END IF;
    v_filled := v_accepted_count + 1 >= v_positions_needed;
  END IF;

  UPDATE public.applications
  SET status = 'ACCEPTED', updated_at = now()
  WHERE id = p_application_id;

  IF v_project_role_id IS NOT NULL THEN
    UPDATE public.project_roles
    SET positions_filled = v_accepted_count + 1, updated_at = now()
    WHERE id = v_project_role_id;

    IF v_filled THEN
      UPDATE public.applications
      SET status = 'REJECTED', updated_at = now()
      WHERE project_role_id = v_project_role_id
        AND status = 'PENDING'
        AND id != p_application_id;
    END IF;
  END IF;

  RETURN jsonb_build_object('success', true, 'filled', v_filled);
END;
$function$;

-- 3. Visitors who are not signed in have no reason to call these.
REVOKE EXECUTE ON FUNCTION public.accept_project_application(bigint) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.reject_project_application(bigint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_project_application(bigint) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.reject_project_application(bigint) TO authenticated, service_role;

-- 4. These only run as database triggers, which do not need this privilege.
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.notify_application_event() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;
