CREATE OR REPLACE FUNCTION public.webinar_mailer_has_work()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.webinar_registrations r
    JOIN public.webinars w ON w.id = r.webinar_id
    WHERE r.cancelled_at IS NULL
      AND (
        (
          w.status = 'publicerad'
          AND (
            NOT EXISTS (
              SELECT 1 FROM public.webinar_email_log l
              WHERE l.registration_id = r.id AND l.kind = 'confirmation'
            )
            OR (
              w.starts_at > now() + interval '15 minutes'
              AND NOT EXISTS (
                SELECT 1 FROM public.webinar_email_log l
                WHERE l.registration_id = r.id AND l.kind = 'reminder_24h'
              )
            )
            OR (
              w.starts_at > now()
              AND NOT EXISTS (
                SELECT 1 FROM public.webinar_email_log l
                WHERE l.registration_id = r.id AND l.kind = 'reminder_15m'
              )
            )
          )
        )
        OR (
          w.status IN ('publicerad', 'genomford')
          AND w.recording_url IS NOT NULL
          AND NOT EXISTS (
            SELECT 1 FROM public.webinar_email_log l
            WHERE l.registration_id = r.id AND l.kind = 'recording'
          )
        )
      )
  );
$function$;

CREATE OR REPLACE FUNCTION public.webinar_mailer_needs_frequent_runs()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.webinar_registrations r
    JOIN public.webinars w ON w.id = r.webinar_id
    WHERE r.cancelled_at IS NULL
      AND (
        (
          w.status = 'publicerad'
          AND w.starts_at > now()
          AND w.starts_at <= now() + interval '24 hours'
        )
        OR (
          w.status IN ('publicerad', 'genomford')
          AND w.recording_url IS NOT NULL
          AND w.starts_at + (w.duration_min * interval '1 minute') <= now()
          AND NOT EXISTS (
            SELECT 1 FROM public.webinar_email_log l
            WHERE l.registration_id = r.id AND l.kind = 'recording'
          )
        )
      )
  );
$function$;

CREATE OR REPLACE FUNCTION public.webinar_sync_mailer_schedule()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_has_work boolean;
  v_schedule text;
BEGIN
  v_has_work := public.webinar_mailer_has_work();
  v_schedule := CASE
    WHEN public.webinar_mailer_needs_frequent_runs() THEN '2-59/5 * * * *'
    ELSE '51 * * * *'
  END;

  -- Job-id 486 är den befintliga, ohanterade schemaläggningen i denna Lovable Cloud-instans.
  -- Vi ändrar bara dess schema och aktivitet; mejlanropet och autentiseringen lämnas orörda.
  PERFORM cron.alter_job(486, schedule := v_schedule, active := v_has_work);
END;
$function$;

CREATE OR REPLACE FUNCTION public.webinar_mailer_tick()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  IF public.webinar_mailer_has_work() THEN
    PERFORM public.webinar_newsletter_maintenance();
  END IF;

  PERFORM public.webinar_sync_mailer_schedule();
END;
$function$;

CREATE OR REPLACE FUNCTION public.webinar_newsletter_cleanup()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  DELETE FROM public.webinar_registrations
  WHERE created_at < now() - interval '24 months';
END;
$function$;

CREATE OR REPLACE FUNCTION public.webinar_schedule_changed()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  PERFORM public.webinar_sync_mailer_schedule();
  RETURN NULL;
END;
$function$;

DROP TRIGGER IF EXISTS webinars_mailer_schedule ON public.webinars;
CREATE TRIGGER webinars_mailer_schedule
AFTER INSERT OR UPDATE OR DELETE ON public.webinars
FOR EACH ROW EXECUTE FUNCTION public.webinar_schedule_changed();

DROP TRIGGER IF EXISTS webinar_registrations_mailer_schedule ON public.webinar_registrations;
CREATE TRIGGER webinar_registrations_mailer_schedule
AFTER INSERT OR UPDATE ON public.webinar_registrations
FOR EACH ROW EXECUTE FUNCTION public.webinar_schedule_changed();

REVOKE EXECUTE ON FUNCTION public.webinar_mailer_has_work() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.webinar_mailer_needs_frequent_runs() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.webinar_sync_mailer_schedule() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.webinar_mailer_tick() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.webinar_newsletter_cleanup() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.webinar_schedule_changed() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.webinar_mailer_has_work() TO service_role;
GRANT EXECUTE ON FUNCTION public.webinar_mailer_needs_frequent_runs() TO service_role;
GRANT EXECUTE ON FUNCTION public.webinar_sync_mailer_schedule() TO service_role;
GRANT EXECUTE ON FUNCTION public.webinar_mailer_tick() TO service_role;
GRANT EXECUTE ON FUNCTION public.webinar_newsletter_cleanup() TO service_role;
GRANT EXECUTE ON FUNCTION public.webinar_schedule_changed() TO service_role;