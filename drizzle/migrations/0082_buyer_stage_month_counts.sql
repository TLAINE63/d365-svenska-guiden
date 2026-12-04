-- stadier.csv i CRM-paketet: sidvisningar per månad (UTC) och köparstadium 1–7. Samma urval som public_buyer_stage_shares
-- (alla besök, sparat stadium per sidvisning). Bara summor; anropas enbart av exportfunktionen med servicerollen.
CREATE OR REPLACE FUNCTION public.buyer_stage_month_counts(_since timestamptz)
RETURNS TABLE(month text, stage text, views bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT to_char(visited_at AT TIME ZONE 'UTC', 'YYYY-MM') AS month, v.stage, count(*)::bigint AS views
  FROM public.visitor_analytics v
  WHERE v.visited_at >= _since
    AND v.stage IN ('1','2','3','4','5','6','7')
  GROUP BY 1, 2
$$;
REVOKE ALL ON FUNCTION public.buyer_stage_month_counts(timestamptz) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.buyer_stage_month_counts(timestamptz) TO service_role;