CREATE OR REPLACE FUNCTION public.page_stage_distribution(_days integer, _include_internal boolean DEFAULT false)
RETURNS TABLE(stage text, views bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  -- Materialization prevents the planner from classifying individual visits.
  WITH paths AS MATERIALIZED (
    SELECT public.page_stage_normalize(page_path) AS path, count(*) AS n
    FROM public.visitor_analytics
    WHERE visited_at > now() - make_interval(days => least(greatest(_days, 1), 365))
      AND (_include_internal OR NOT is_internal)
    GROUP BY 1
  ), classified AS MATERIALIZED (
    SELECT public.page_stage_for_path(p.path) AS stage, p.n
    FROM paths p
  )
  SELECT c.stage, sum(c.n)::bigint AS views
  FROM classified c
  GROUP BY c.stage
$$;

CREATE OR REPLACE FUNCTION public.page_stage_unmarked(_days integer, _include_internal boolean DEFAULT false)
RETURNS TABLE(path text, views bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  -- Keep the stage predicate outside the grouped visits; without this barrier
  -- PostgreSQL can push it down and run every rule for every visit.
  WITH paths AS MATERIALIZED (
    SELECT public.page_stage_normalize(page_path) AS path, count(*) AS n
    FROM public.visitor_analytics
    WHERE visited_at > now() - make_interval(days => least(greatest(_days, 1), 365))
      AND (_include_internal OR NOT is_internal)
    GROUP BY 1
  )
  SELECT p.path, p.n::bigint AS views
  FROM paths p
  WHERE public.page_stage_for_path(p.path) = 'omarkt'
  ORDER BY p.n DESC, p.path
  LIMIT 300
$$;

REVOKE EXECUTE ON FUNCTION public.page_stage_distribution(integer, boolean) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.page_stage_unmarked(integer, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.page_stage_distribution(integer, boolean) TO service_role;
GRANT EXECUTE ON FUNCTION public.page_stage_unmarked(integer, boolean) TO service_role;