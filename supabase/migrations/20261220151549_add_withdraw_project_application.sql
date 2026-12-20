-- Lets applicants take back their own pending application. Safe to re-run; no table data is changed.
-- Applicants have no UPDATE access to applications, so this function is the only way to do it.
CREATE OR REPLACE FUNCTION public.withdraw_project_application(p_application_id bigint)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_status text;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Not authenticated');
  END IF;

  -- Locking the row means a simultaneous accept or reject finishes first, then is seen here
  SELECT a.status INTO v_status
  FROM public.applications a
  WHERE a.id = p_application_id AND a.applicant_id = auth.uid()
  FOR UPDATE;

  -- Same answer for someone else's application, so it reveals nothing
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Application not found');
  END IF;

  IF UPPER(COALESCE(v_status, '')) != 'PENDING' THEN
    RETURN jsonb_build_object('success', false, 'error',
      CASE UPPER(COALESCE(v_status, ''))
        WHEN 'ACCEPTED' THEN 'This application has already been accepted.'
        WHEN 'REJECTED' THEN 'This application has already been closed.'
        WHEN 'WITHDRAWN' THEN 'You have already withdrawn this application.'
        ELSE 'This application cannot be withdrawn.'
      END);
  END IF;

  UPDATE public.applications
  SET status = 'WITHDRAWN', updated_at = now()
  WHERE id = p_application_id;

  RETURN jsonb_build_object('success', true);
END;
$function$;

REVOKE ALL ON FUNCTION public.withdraw_project_application(bigint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.withdraw_project_application(bigint) TO authenticated, service_role;
