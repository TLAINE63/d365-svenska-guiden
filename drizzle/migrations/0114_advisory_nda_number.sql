CREATE SEQUENCE IF NOT EXISTS public.advisory_nda_seq;

CREATE OR REPLACE FUNCTION public.advisory_next_nda_number()
RETURNS text
LANGUAGE sql
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT 'NDA-' || to_char(now() AT TIME ZONE 'Europe/Stockholm', 'YYYY') || '-' || lpad(nextval('public.advisory_nda_seq')::text, 4, '0')
$$;

REVOKE ALL ON FUNCTION public.advisory_next_nda_number() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.advisory_next_nda_number() TO service_role;
REVOKE ALL ON SEQUENCE public.advisory_nda_seq FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SEQUENCE public.advisory_nda_seq TO service_role;