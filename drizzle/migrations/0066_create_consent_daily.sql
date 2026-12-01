CREATE TABLE public.consent_daily (
  day date NOT NULL,
  site text NOT NULL,
  consent_version text NOT NULL,
  shown integer NOT NULL DEFAULT 0,
  accepted integer NOT NULL DEFAULT 0,
  declined integer NOT NULL DEFAULT 0,
  custom integer NOT NULL DEFAULT 0,
  custom_marketing integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (day, site, consent_version)
);

GRANT SELECT ON public.consent_daily TO authenticated;
GRANT ALL ON public.consent_daily TO service_role;

ALTER TABLE public.consent_daily ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can read consent counts"
ON public.consent_daily FOR SELECT TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE OR REPLACE FUNCTION public.consent_log_event(_site text, _version text, _event text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  d date := (now() AT TIME ZONE 'Europe/Stockholm')::date;
BEGIN
  IF _event NOT IN ('shown', 'accepted', 'declined', 'custom_on', 'custom_off') THEN
    RAISE EXCEPTION 'invalid_event';
  END IF;
  INSERT INTO public.consent_daily (day, site, consent_version, shown, accepted, declined, custom, custom_marketing)
  VALUES (
    d, _site, _version,
    (_event = 'shown')::int,
    (_event = 'accepted')::int,
    (_event = 'declined')::int,
    (_event IN ('custom_on', 'custom_off'))::int,
    (_event = 'custom_on')::int
  )
  ON CONFLICT (day, site, consent_version) DO UPDATE SET
    shown = public.consent_daily.shown + EXCLUDED.shown,
    accepted = public.consent_daily.accepted + EXCLUDED.accepted,
    declined = public.consent_daily.declined + EXCLUDED.declined,
    custom = public.consent_daily.custom + EXCLUDED.custom,
    custom_marketing = public.consent_daily.custom_marketing + EXCLUDED.custom_marketing,
    updated_at = now();
END;
$$;

REVOKE EXECUTE ON FUNCTION public.consent_log_event(text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consent_log_event(text, text, text) TO service_role;