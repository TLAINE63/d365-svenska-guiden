CREATE TABLE public.vaam_events (
  id text PRIMARY KEY,
  event text NOT NULL,
  version integer,
  occurred_at timestamptz NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  prospect_id text,
  prospect_email text,
  prospect_linkedin text,
  prospect_firstname text,
  prospect_lastname text,
  prospect_company text,
  prospect_jobtitle text,
  enrollment_id text,
  sequence_id text,
  sequence_name text,
  detail text,
  link_url text,
  thread_link text,
  reason text,
  raw jsonb NOT NULL
);

GRANT SELECT ON public.vaam_events TO authenticated;
GRANT ALL ON public.vaam_events TO service_role;

ALTER TABLE public.vaam_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can read vaam events"
ON public.vaam_events FOR SELECT TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE INDEX vaam_events_occurred_at_idx ON public.vaam_events (occurred_at);
CREATE INDEX vaam_events_prospect_email_idx ON public.vaam_events (prospect_email);