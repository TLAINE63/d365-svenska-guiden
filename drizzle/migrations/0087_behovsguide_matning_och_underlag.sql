ALTER TABLE public.buyer_events DROP CONSTRAINT buyer_events_event_type_check;
ALTER TABLE public.buyer_events ADD CONSTRAINT buyer_events_event_type_check CHECK (event_type = ANY (ARRAY['tool_started','tool_completed','partner_compare','shortlist_created','kravspec_downloaded','plan_saved','send_result_submitted','request_submitted','second_opinion_submitted','contact_submitted','booking_click','newsletter_submitted','tool_step','tool_deepened']));
ALTER TABLE public.buyer_events ADD COLUMN step text NOT NULL DEFAULT '';
ALTER TABLE public.buyer_events ADD CONSTRAINT buyer_events_step_check CHECK (step ~ '^[A-Za-z0-9]{0,20}$');
COMMENT ON COLUMN public.buyer_events.step IS 'Skärmens namn för tool_step (t.ex. skarm1, skarm2A, A1). Tom för övriga händelser. Aldrig svar.';
DROP INDEX public.buyer_events_once_per_session;
CREATE UNIQUE INDEX buyer_events_once_per_session ON public.buyer_events (session_id, event_type, tool, step);
CREATE INDEX buyer_events_tool_type_idx ON public.buyer_events (tool, event_type, created_at DESC);

ALTER TABLE public.result_summary_requests ADD COLUMN tool_context jsonb;
ALTER TABLE public.forfragningar ADD COLUMN tool_context jsonb;
COMMENT ON COLUMN public.result_summary_requests.tool_context IS 'Verktygens underlag vid inskick (stated_ = uppgivet av besökaren, engine_ = härlett av guiden).';
COMMENT ON COLUMN public.forfragningar.tool_context IS 'Verktygens underlag vid inskick (stated_ = uppgivet av besökaren, engine_ = härlett av guiden).';

CREATE POLICY "Anyone can read guide rules" ON public.site_settings FOR SELECT TO anon, authenticated USING (key = 'behovsguide_rules');