DROP POLICY IF EXISTS "Publikt innehåll kan läsas av alla" ON public.partner_public_insights;

CREATE POLICY "Insikter läses bara för publikt listade partners"
ON public.partner_public_insights
FOR SELECT
TO anon, authenticated
USING (
  partner_id IN (SELECT id FROM public.partners_public)
  OR partner_id IN (SELECT id FROM public.partners_basic_public)
);