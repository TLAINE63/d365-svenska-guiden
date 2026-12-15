CREATE OR REPLACE FUNCTION public.industry_stats_path(_url text) RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
 SELECT CASE WHEN _url ~ '^/[^/]' OR _url = '/' THEN coalesce(nullif(regexp_replace(split_part(split_part(_url,'?',1),'#',1),'/+$',''),''),'/')
 WHEN _url ~* '^https?://(www\.)?(d365\.se|d365-svenska-guiden\.lovable\.app)(/|$)' THEN coalesce(nullif(regexp_replace(split_part(split_part(regexp_replace(_url,'^https?://[^/]+','', 'i'),'?',1),'#',1),'/+$',''),''),'/') ELSE NULL END
$$;
REVOKE ALL ON FUNCTION public.industry_stats_path(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.industry_stats_path(text) TO service_role;
CREATE OR REPLACE FUNCTION public.editor_industry_stats(_groups jsonb) RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
WITH mapping AS (
 SELECT g->>'slug' slug, lower(trim(label)) label FROM jsonb_array_elements(_groups) g CROSS JOIN LATERAL jsonb_array_elements_text(g->'industries') label
), latest AS (
 SELECT DISTINCT ON (organisation_uuid) organisation_uuid,company_industry,company_size,session_started_at,session_ended_at,visited_urls,synced_at FROM snitcher_visits WHERE organisation_uuid IS NOT NULL ORDER BY organisation_uuid,synced_at DESC,id DESC
), paths AS (
 SELECT DISTINCT l.organisation_uuid, public.industry_stats_path(CASE WHEN jsonb_typeof(u)='string' THEN u#>>'{}' ELSE u->>'url' END) path
 FROM latest l CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(l.visited_urls)='array' THEN l.visited_urls ELSE '[]'::jsonb END) u
), own_paths AS (
 SELECT * FROM paths WHERE path IS NOT NULL AND path !~ '^/(admin|redaktion|forhandsvisning|partner-update|partner-uppdatering|partner-events|partner-performance|isv-profil|isv-erbjudande|auth|konto|avregistrera|bekrafta-forfragan)(/|$)'
), companies AS (
 SELECT l.*, coalesce(m.slug,'unmapped') slug FROM latest l LEFT JOIN mapping m ON m.label=lower(trim(l.company_industry)) WHERE EXISTS (SELECT 1 FROM own_paths p WHERE p.organisation_uuid=l.organisation_uuid)
), keys AS (
 SELECT g->>'slug' slug FROM jsonb_array_elements(_groups) g UNION ALL SELECT 'unmapped'
), sizes AS (
 SELECT slug,coalesce(nullif(trim(company_size),''),'Uppgift saknas') label,count(*) n FROM companies GROUP BY 1,2
), source_labels AS (
 SELECT slug,coalesce(nullif(trim(company_industry),''),'Uppgift saknas') label,count(*) n FROM companies GROUP BY 1,2
), page_counts AS (
 SELECT c.slug,p.path,count(DISTINCT c.organisation_uuid) companies FROM companies c JOIN own_paths p USING(organisation_uuid) GROUP BY 1,2
), ranked_pages AS (
 SELECT *, row_number() OVER(PARTITION BY slug ORDER BY companies DESC,path) rank FROM page_counts
), traffic AS (
 SELECT public.industry_stats_path(page_path) path, visited_at, coalesce(nullif(nullif(ip_anonymized,''),'unknown'),session_id) identity
 FROM visitor_analytics WHERE coalesce(user_agent,'') !~* '(bot|crawl|spider|headless|lighthouse|scrap|python|curl|wget|monitor)'
), content AS (
 SELECT k.slug,t.* FROM keys k JOIN traffic t ON t.path='/branscher/'||k.slug OR t.path='/artiklar/dynamics-365-'||k.slug WHERE k.slug<>'unmapped'
), bounds AS (
 SELECT least((SELECT min(session_started_at) FROM companies),(SELECT min(visited_at) FROM content),now()) first_at
), months AS (
 SELECT to_char(d,'YYYY-MM') AS bucket FROM bounds CROSS JOIN LATERAL generate_series(date_trunc('month',greatest(first_at,'2000-01-01'::timestamptz)),date_trunc('month',now()),'1 month') d
), first_month AS (
 SELECT slug,to_char(session_started_at AT TIME ZONE 'UTC','YYYY-MM') AS bucket,count(*) n FROM companies GROUP BY 1,2
), last_month AS (
 SELECT slug,to_char(coalesce(session_ended_at,session_started_at) AT TIME ZONE 'UTC','YYYY-MM') AS bucket,count(*) n FROM companies GROUP BY 1,2
), content_month AS (
 SELECT slug,to_char(visited_at AT TIME ZONE 'UTC','YYYY-MM') AS bucket,count(*) views,count(DISTINCT identity) visitors FROM content GROUP BY 1,2
), content_total AS (
 SELECT slug,count(*) views,count(DISTINCT identity) visitors FROM content GROUP BY 1
)
SELECT jsonb_build_object(
 'synced_at',(SELECT max(synced_at) FROM latest), 'first_seen',(SELECT first_at FROM bounds),
 'companies',(SELECT count(*) FROM companies), 'excluded_companies',(SELECT count(*) FROM latest)-(SELECT count(*) FROM companies),
 'groups',(SELECT jsonb_agg(jsonb_build_object(
  'slug',k.slug,'companies',(SELECT count(*) FROM companies c WHERE c.slug=k.slug),
  'content_views',coalesce(ct.views,0),'content_visitors',coalesce(ct.visitors,0),
  'sizes',coalesce((SELECT jsonb_agg(jsonb_build_object('label',s.label,'companies',s.n) ORDER BY s.label) FROM sizes s WHERE s.slug=k.slug),'[]'::jsonb),
  'source_labels',coalesce((SELECT jsonb_agg(jsonb_build_object('label',s.label,'companies',s.n) ORDER BY s.n DESC,s.label) FROM source_labels s WHERE s.slug=k.slug),'[]'::jsonb),
  'pages',coalesce((SELECT jsonb_agg(jsonb_build_object('path',p.path,'companies',p.companies) ORDER BY p.rank) FROM ranked_pages p WHERE p.slug=k.slug AND p.rank<=50),'[]'::jsonb),
  'page_count',(SELECT count(*) FROM page_counts p WHERE p.slug=k.slug),
  'months',(SELECT jsonb_agg(jsonb_build_object('month',m.bucket,'first_seen',coalesce(f.n,0),'last_seen',coalesce(l.n,0),'content_views',coalesce(cm.views,0),'content_visitors',coalesce(cm.visitors,0)) ORDER BY m.bucket) FROM months m LEFT JOIN first_month f ON f.bucket=m.bucket AND f.slug=k.slug LEFT JOIN last_month l ON l.bucket=m.bucket AND l.slug=k.slug LEFT JOIN content_month cm ON cm.bucket=m.bucket AND cm.slug=k.slug)
 ) ORDER BY k.slug) FROM keys k LEFT JOIN content_total ct ON ct.slug=k.slug)
)
$$;
REVOKE ALL ON FUNCTION public.editor_industry_stats(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.editor_industry_stats(jsonb) TO service_role;