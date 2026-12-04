CREATE TABLE public.newsletter_partner_deliveries (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 issue_id uuid NOT NULL REFERENCES public.newsletter_issues(id) ON DELETE CASCADE,
 partner_slug text NOT NULL,
 status text NOT NULL DEFAULT 'misslyckad' CHECK(status IN ('misslyckad','skickad')),
 message_id text,
 sent_at timestamptz,
 error text,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(issue_id,partner_slug)
);
GRANT ALL ON public.newsletter_partner_deliveries TO service_role;
REVOKE ALL ON public.newsletter_partner_deliveries FROM anon, authenticated;
ALTER TABLE public.newsletter_partner_deliveries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service manages partner deliveries" ON public.newsletter_partner_deliveries FOR ALL TO service_role USING (true) WITH CHECK (true);
INSERT INTO public.newsletter_partner_deliveries(issue_id,partner_slug,status,message_id,sent_at)
 SELECT d.issue_id,s.partner_slug,CASE WHEN bool_or(d.status='skickad') THEN 'skickad' ELSE 'misslyckad' END,min(d.message_id),max(d.sent_at)
 FROM public.newsletter_deliveries d JOIN public.newsletter_subscribers s ON s.id=d.subscriber_id JOIN public.newsletter_issues i ON i.id=d.issue_id
 WHERE i.type='partner' AND s.partner_slug IS NOT NULL
 GROUP BY d.issue_id,s.partner_slug;
ALTER TABLE public.newsletter_subscribers ADD COLUMN unsubscribe_requested_at timestamptz;