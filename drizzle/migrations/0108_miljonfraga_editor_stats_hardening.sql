CREATE OR REPLACE FUNCTION public.miljonfraga_editor_stats()
RETURNS TABLE(
  question_id uuid,
  views bigint,
  visitors bigint,
  votes bigint,
  vote_share numeric,
  sources jsonb,
  related_clicks bigint,
  next_step_clicks bigint,
  shares bigint,
  homepage_clicks bigint
)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
WITH published AS (
  SELECT q.id, q.number, q.slug, q.published_at,
    LEAD(q.published_at) OVER (ORDER BY q.published_at, q.number) AS current_until
  FROM public.miljonfragor q
  WHERE q.published_at IS NOT NULL AND q.published_at <= now()
), session_starts AS (
  SELECT DISTINCT ON (v.session_id) v.session_id, v.utm_source, v.referrer
  FROM public.visitor_analytics v
  WHERE v.session_id IS NOT NULL AND v.session_id <> ''
  ORDER BY v.session_id, v.visited_at, v.id
), visits AS MATERIALIZED (
  SELECT p.id AS question_id,
    COALESCE(NULLIF(v.session_id, ''), NULLIF(v.ip_anonymized, ''), v.id::text) AS visitor_key,
    CASE
      WHEN COALESCE(NULLIF(BTRIM(s.utm_source), ''), NULLIF(BTRIM(v.utm_source), ''), '') ~* '(linkedin|lnkd)'
        OR COALESCE(NULLIF(BTRIM(s.referrer), ''), NULLIF(BTRIM(v.referrer), ''), '') ~* '(linkedin\.com|lnkd\.in)' THEN 'LinkedIn'
      WHEN COALESCE(NULLIF(BTRIM(s.utm_source), ''), NULLIF(BTRIM(v.utm_source), ''), '') ~* '(google|bing|duckduckgo|yahoo|ecosia)'
        OR COALESCE(NULLIF(BTRIM(s.referrer), ''), NULLIF(BTRIM(v.referrer), ''), '') ~* '(google\.|bing\.|duckduckgo|yahoo\.|ecosia)' THEN 'Sökmotor'
      WHEN COALESCE(NULLIF(BTRIM(s.utm_source), ''), NULLIF(BTRIM(v.utm_source), ''), '') ~* '(newsletter|nyhetsbrev|manadsbrev|månadsbrev|email|mail)' THEN 'Nyhetsbrev / e-post'
      WHEN COALESCE(NULLIF(BTRIM(s.utm_source), ''), NULLIF(BTRIM(v.utm_source), ''), '') ~* '^(d365|d365\.se|businesscentral|businesscentral\.se)$'
        OR COALESCE(NULLIF(BTRIM(s.referrer), ''), NULLIF(BTRIM(v.referrer), ''), '') ~* 'https?://(www\.)?(d365|businesscentral)\.se' THEN 'd365.se'
      WHEN COALESCE(NULLIF(BTRIM(s.utm_source), ''), NULLIF(BTRIM(v.utm_source), ''), '') <> '' THEN 'Kampanj (övrig)'
      WHEN COALESCE(NULLIF(BTRIM(s.referrer), ''), NULLIF(BTRIM(v.referrer), ''), '') = '' THEN 'Direkt eller okänd'
      ELSE 'Övriga hänvisningar'
    END AS source
  FROM published p
  JOIN public.visitor_analytics v ON (
    v.page_path IN ('/miljonfragan/' || p.slug, '/miljonfragan/' || p.slug || '/')
    OR (
      v.page_path IN ('/miljonfragan', '/miljonfragan/')
      AND v.visited_at >= p.published_at
      AND (p.current_until IS NULL OR v.visited_at < p.current_until)
    )
  )
  LEFT JOIN session_starts s ON s.session_id = v.session_id
  WHERE COALESCE(v.user_agent, '') !~* '(bot|crawl|spider|headless|lighthouse|scrap|python|curl|wget|monitor)'
), visit_totals AS (
  SELECT v.question_id, COUNT(*) AS views, COUNT(DISTINCT v.visitor_key) AS visitors
  FROM visits v GROUP BY v.question_id
), source_totals AS (
  SELECT v.question_id, v.source, COUNT(DISTINCT v.visitor_key) AS visitors
  FROM visits v GROUP BY v.question_id, v.source
), source_lists AS (
  SELECT s.question_id, jsonb_agg(jsonb_build_object('source', s.source, 'visitors', s.visitors) ORDER BY s.visitors DESC, s.source) AS sources
  FROM source_totals s GROUP BY s.question_id
), vote_totals AS (
  SELECT v.question_id, COUNT(*) AS votes FROM public.miljonfraga_votes v GROUP BY v.question_id
), event_totals AS (
  SELECT q.id AS question_id, e.event_name, COUNT(*) AS events
  FROM public.funnel_events e
  JOIN public.miljonfragor q ON e.metadata->>'number' = q.number::text
  WHERE e.event_name IN ('miljonfraga_related_clicked', 'miljonfraga_next_step_clicked', 'miljonfraga_shared', 'miljonfraga_home_clicked')
  GROUP BY q.id, e.event_name
)
SELECT q.id,
  COALESCE(t.views, 0),
  COALESCE(t.visitors, 0),
  COALESCE(v.votes, 0),
  CASE WHEN COALESCE(t.visitors, 0) > 0 THEN ROUND(COALESCE(v.votes, 0) * 100.0 / t.visitors, 1) ELSE 0 END,
  COALESCE(s.sources, '[]'::jsonb),
  COALESCE(SUM(CASE WHEN e.event_name = 'miljonfraga_related_clicked' THEN e.events ELSE 0 END), 0),
  COALESCE(SUM(CASE WHEN e.event_name = 'miljonfraga_next_step_clicked' THEN e.events ELSE 0 END), 0),
  COALESCE(SUM(CASE WHEN e.event_name = 'miljonfraga_shared' THEN e.events ELSE 0 END), 0),
  COALESCE(SUM(CASE WHEN e.event_name = 'miljonfraga_home_clicked' THEN e.events ELSE 0 END), 0)
FROM public.miljonfragor q
LEFT JOIN visit_totals t ON t.question_id = q.id
LEFT JOIN vote_totals v ON v.question_id = q.id
LEFT JOIN source_lists s ON s.question_id = q.id
LEFT JOIN event_totals e ON e.question_id = q.id
GROUP BY q.id, t.views, t.visitors, v.votes, s.sources
$$;
REVOKE ALL ON FUNCTION public.miljonfraga_editor_stats() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.miljonfraga_editor_stats() TO service_role;