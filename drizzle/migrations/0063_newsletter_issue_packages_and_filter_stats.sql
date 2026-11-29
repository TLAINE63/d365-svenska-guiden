CREATE TABLE public.newsletter_issues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL CHECK (type IN ('kund', 'partner', 'fpaa')),
  list text NOT NULL CHECK (list IN ('kopare', 'partner', 'nyhetsbrev')),
  issue text NOT NULL CHECK (issue ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  period text CHECK (period IS NULL OR period ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  subject text NOT NULL,
  preheader text NOT NULL DEFAULT '',
  html text NOT NULL,
  partner_sections jsonb NOT NULL DEFAULT '{}'::jsonb,
  bc_partner jsonb NOT NULL DEFAULT '{}'::jsonb,
  partner_names jsonb NOT NULL DEFAULT '{}'::jsonb,
  generated_at timestamptz,
  status text NOT NULL DEFAULT 'inlast' CHECK (status IN ('inlast', 'testad', 'skickas', 'skickad')),
  uploaded_at timestamptz NOT NULL DEFAULT now(),
  test_sent_at timestamptz,
  sent_at timestamptz,
  recipients integer NOT NULL DEFAULT 0 CHECK (recipients >= 0),
  sent_count integer NOT NULL DEFAULT 0 CHECK (sent_count >= 0),
  failed_count integer NOT NULL DEFAULT 0 CHECK (failed_count >= 0),
  UNIQUE (type, issue),
  CHECK ((type = 'kund' AND list = 'kopare') OR (type = 'partner' AND list = 'partner') OR (type = 'fpaa' AND list = 'nyhetsbrev'))
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.newsletter_issues TO authenticated;
GRANT ALL ON public.newsletter_issues TO service_role;
ALTER TABLE public.newsletter_issues ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Administrators manage newsletter issues" ON public.newsletter_issues
  FOR ALL TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE TABLE public.newsletter_deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id uuid NOT NULL REFERENCES public.newsletter_issues(id) ON DELETE CASCADE,
  subscriber_id uuid NOT NULL REFERENCES public.newsletter_subscribers(id),
  email text NOT NULL,
  status text NOT NULL CHECK (status IN ('skickad', 'misslyckad', 'studs')),
  error text,
  message_id text,
  sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (issue_id, subscriber_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.newsletter_deliveries TO authenticated;
GRANT ALL ON public.newsletter_deliveries TO service_role;
ALTER TABLE public.newsletter_deliveries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Administrators read newsletter deliveries" ON public.newsletter_deliveries
  FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE INDEX newsletter_deliveries_message_id_idx ON public.newsletter_deliveries(message_id) WHERE message_id IS NOT NULL;
CREATE INDEX newsletter_deliveries_email_idx ON public.newsletter_deliveries(email);

CREATE TABLE public.partner_filter_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  occurred_at timestamptz NOT NULL DEFAULT now(),
  site text NOT NULL DEFAULT 'd365.se' CHECK (site = 'd365.se'),
  page_path text NOT NULL,
  dimension text NOT NULL CHECK (dimension IN ('bransch', 'produkt', 'geografi', 'storlek')),
  value text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('filter', 'search'))
);
GRANT SELECT ON public.partner_filter_events TO authenticated;
GRANT ALL ON public.partner_filter_events TO service_role;
ALTER TABLE public.partner_filter_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Administrators read filter events" ON public.partner_filter_events
  FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE INDEX partner_filter_events_time_idx ON public.partner_filter_events(occurred_at);
CREATE INDEX partner_filter_events_value_idx ON public.partner_filter_events(dimension, value, occurred_at);