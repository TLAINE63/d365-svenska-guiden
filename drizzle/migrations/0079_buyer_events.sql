CREATE TABLE public.buyer_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  session_id text NOT NULL,
  event_type text NOT NULL,
  tool text NOT NULL DEFAULT '',
  stage text,
  product_tags text[] NOT NULL DEFAULT '{}',
  existing_customer_context boolean NOT NULL DEFAULT false,
  is_internal boolean NOT NULL DEFAULT false,
  CONSTRAINT buyer_events_event_type_check CHECK (event_type IN (
    'tool_started','tool_completed','partner_compare','shortlist_created','kravspec_downloaded','plan_saved',
    'send_result_submitted','request_submitted','second_opinion_submitted','contact_submitted','booking_click','newsletter_submitted')),
  CONSTRAINT buyer_events_session_len CHECK (char_length(session_id) BETWEEN 8 AND 100),
  CONSTRAINT buyer_events_tool_len CHECK (char_length(tool) <= 60)
);
COMMENT ON TABLE public.buyer_events IS 'Genomförda köparaktiviteter (köpresan Del F). Anonymt: ingen bolagsidentitet, inga kontaktuppgifter. Skrivs bara av funktionen track-buyer-event.';
-- Högst en händelse per session, händelsetyp och verktyg.
CREATE UNIQUE INDEX buyer_events_once_per_session ON public.buyer_events (session_id, event_type, tool);
CREATE INDEX buyer_events_created_at_idx ON public.buyer_events (created_at DESC);
GRANT ALL ON public.buyer_events TO service_role;
ALTER TABLE public.buyer_events ENABLE ROW LEVEL SECURITY;