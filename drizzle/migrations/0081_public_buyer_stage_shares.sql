-- Partnerstatistik: sidvisningar per köparstadium (1–7), senaste 90 dagarna. Läser det sparade stadiet per sidvisning,
-- som räknas om vid varje aktivering av stadiereglerna. Bara totalsiffror, inga sökvägar eller id:n.
CREATE OR REPLACE FUNCTION public.public_buyer_stage_shares()
RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT coalesce(jsonb_agg(jsonb_build_object('stage', t.stage, 'count', t.n) ORDER BY t.stage), '[]'::jsonb)
  FROM (
    SELECT stage, count(*) AS n
    FROM public.visitor_analytics
    WHERE visited_at >= now() - interval '90 days'
      AND stage IN ('1','2','3','4','5','6','7')
    GROUP BY stage
  ) t
$$;
REVOKE ALL ON FUNCTION public.public_buyer_stage_shares() FROM public;
GRANT EXECUTE ON FUNCTION public.public_buyer_stage_shares() TO anon, authenticated, service_role;