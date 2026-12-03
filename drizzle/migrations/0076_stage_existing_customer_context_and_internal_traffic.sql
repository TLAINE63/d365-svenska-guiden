ALTER TABLE public.page_stage_rules ADD COLUMN IF NOT EXISTS existing_customer_context boolean NOT NULL DEFAULT false;
ALTER TABLE public.page_stage_rule_drafts ADD COLUMN IF NOT EXISTS existing_customer_context boolean NOT NULL DEFAULT false;

ALTER TABLE public.page_stage_rules DROP CONSTRAINT page_stage_rules_stage_check;
ALTER TABLE public.page_stage_rules ADD CONSTRAINT page_stage_rules_stage_check CHECK (stage = ANY (ARRAY['1','2','3','4','5','6','7','efter','partner','partneradmin','intern','neutral']));
ALTER TABLE public.page_stage_rule_drafts DROP CONSTRAINT page_stage_rules_stage_check;
ALTER TABLE public.page_stage_rule_drafts ADD CONSTRAINT page_stage_rules_stage_check CHECK (stage = ANY (ARRAY['1','2','3','4','5','6','7','efter','partner','partneradmin','intern','neutral']));

ALTER TABLE public.visitor_analytics
  ADD COLUMN IF NOT EXISTS existing_customer_context boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_internal boolean NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS visitor_analytics_session_id_idx ON public.visitor_analytics (session_id);

-- Interna IP-adresser (valfri lista i admin). Bara service_role når tabellen.
CREATE TABLE public.internal_traffic_ips (
  ip text PRIMARY KEY CHECK (ip ~ '^[0-9a-fA-F:.]{3,45}$'),
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.internal_traffic_ips TO service_role;
ALTER TABLE public.internal_traffic_ips ENABLE ROW LEVEL SECURITY;

-- Sammanhanget följer samma första-träff-regel som stadiet.
CREATE OR REPLACE FUNCTION public.page_stage_context_for_path(_path text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT coalesce((
    SELECT r.existing_customer_context FROM public.page_stage_rules r
    WHERE r.active
      AND public.page_stage_normalize(_path) LIKE replace(replace(replace(replace(lower(btrim(r.pattern)), '\', '\\'), '%', '\%'), '_', '\_'), '*', '%')
    ORDER BY r.priority, r.pattern
    LIMIT 1
  ), false)
$$;
REVOKE EXECUTE ON FUNCTION public.page_stage_context_for_path(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.page_stage_context_for_path(text) TO service_role;

CREATE OR REPLACE FUNCTION public.visitor_analytics_set_stage()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  NEW.stage := public.page_stage_for_path(NEW.page_path);
  NEW.existing_customer_context := public.page_stage_context_for_path(NEW.page_path);
  RETURN NEW;
END $$;

-- Statistikfunktionerna utesluter intern trafik om inget annat anges.
DROP FUNCTION public.page_stage_distribution(integer);
CREATE FUNCTION public.page_stage_distribution(_days integer, _include_internal boolean DEFAULT false)
RETURNS TABLE(stage text, views bigint) LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT public.page_stage_for_path(p.path) AS stage, sum(p.n)::bigint AS views
  FROM (
    SELECT public.page_stage_normalize(page_path) AS path, count(*) AS n
    FROM public.visitor_analytics
    WHERE visited_at > now() - make_interval(days => least(greatest(_days, 1), 365))
      AND (_include_internal OR NOT is_internal)
    GROUP BY 1
  ) p
  GROUP BY 1
$$;

DROP FUNCTION public.page_stage_path_views(integer);
CREATE FUNCTION public.page_stage_path_views(_days integer, _include_internal boolean DEFAULT false)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT coalesce(jsonb_agg(jsonb_build_object('path', p.path, 'views', p.n)), '[]'::jsonb)
  FROM (
    SELECT public.page_stage_normalize(page_path) AS path, count(*) AS n
    FROM public.visitor_analytics
    WHERE visited_at > now() - make_interval(days => least(greatest(_days, 1), 365))
      AND (_include_internal OR NOT is_internal)
    GROUP BY 1
  ) p
$$;

DROP FUNCTION public.page_stage_unmarked(integer);
CREATE FUNCTION public.page_stage_unmarked(_days integer, _include_internal boolean DEFAULT false)
RETURNS TABLE(path text, views bigint) LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT p.path, p.n::bigint AS views
  FROM (
    SELECT public.page_stage_normalize(page_path) AS path, count(*) AS n
    FROM public.visitor_analytics
    WHERE visited_at > now() - make_interval(days => least(greatest(_days, 1), 365))
      AND (_include_internal OR NOT is_internal)
    GROUP BY 1
  ) p
  WHERE public.page_stage_for_path(p.path) = 'omarkt'
  ORDER BY p.n DESC, p.path
  LIMIT 300
$$;

REVOKE EXECUTE ON FUNCTION public.page_stage_distribution(integer, boolean) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.page_stage_path_views(integer, boolean) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.page_stage_unmarked(integer, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.page_stage_distribution(integer, boolean) TO service_role;
GRANT EXECUTE ON FUNCTION public.page_stage_path_views(integer, boolean) TO service_role;
GRANT EXECUTE ON FUNCTION public.page_stage_unmarked(integer, boolean) TO service_role;

CREATE OR REPLACE FUNCTION public.page_stage_activate(_comment text DEFAULT NULL::text, _restore_version integer DEFAULT NULL::integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE
  current_version integer;
  changed_rows integer;
  restored_rules jsonb;
  defaults jsonb;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('page_stage_activate'));
  SELECT coalesce(max(version), 0) INTO current_version FROM public.page_stage_versions;

  IF _restore_version IS NOT NULL THEN
    SELECT rules INTO restored_rules FROM public.page_stage_versions WHERE version = _restore_version;
    IF restored_rules IS NULL THEN
      RAISE EXCEPTION 'page_stage_activate: okänd version %', _restore_version;
    END IF;
    defaults := public.page_stage_column_defaults('public.page_stage_rule_drafts'::regclass);
    DELETE FROM public.page_stage_rule_drafts WHERE id IS NOT NULL;
    -- Kolumner som saknas i en äldre versionskopia får tabellens standardvärde.
    INSERT INTO public.page_stage_rule_drafts
    SELECT (jsonb_populate_record(NULL::public.page_stage_rule_drafts, defaults || e)).*
    FROM jsonb_array_elements(restored_rules) e;
  END IF;

  -- Utkastet blir den aktiva regeluppsättningen (kolumnerna matchas på namn).
  DELETE FROM public.page_stage_rules WHERE id IS NOT NULL;
  INSERT INTO public.page_stage_rules
  SELECT (jsonb_populate_record(NULL::public.page_stage_rules, to_jsonb(d))).*
  FROM public.page_stage_rule_drafts d;

  -- Spara tidigare stadium per sidvisning med versionsnummer och räkna sedan om.
  -- Stadiet räknas ut en gång per sökväg (MATERIALIZED), inte en gång per sidvisning.
  WITH v AS MATERIALIZED (
    SELECT id AS visit_id, stage AS old_stage, public.page_stage_normalize(page_path) AS path FROM public.visitor_analytics
  ),
  paths AS MATERIALIZED (
    SELECT DISTINCT path FROM v
  ),
  m AS MATERIALIZED (
    SELECT path, public.page_stage_for_path(path) AS new_stage FROM paths
  ),
  ch AS MATERIALIZED (
    SELECT v.visit_id, v.old_stage, m.new_stage
    FROM v JOIN m ON m.path = v.path
    WHERE v.old_stage IS DISTINCT FROM m.new_stage
  ),
  h AS (
    INSERT INTO public.page_stage_visit_history (visit_id, version, stage)
    SELECT ch.visit_id, current_version, ch.old_stage FROM ch WHERE ch.old_stage IS NOT NULL
    ON CONFLICT DO NOTHING
  )
  UPDATE public.visitor_analytics va SET stage = ch.new_stage FROM ch WHERE va.id = ch.visit_id;
  GET DIAGNOSTICS changed_rows = ROW_COUNT;

  -- Sammanhanget (befintlig kund) följer den aktiva regeln och räknas om på samma sätt.
  WITH paths AS MATERIALIZED (
    SELECT DISTINCT public.page_stage_normalize(page_path) AS path FROM public.visitor_analytics
  ),
  c AS MATERIALIZED (
    SELECT path, public.page_stage_context_for_path(path) AS ctx FROM paths
  )
  UPDATE public.visitor_analytics va SET existing_customer_context = c.ctx
  FROM c
  WHERE public.page_stage_normalize(va.page_path) = c.path AND va.existing_customer_context IS DISTINCT FROM c.ctx;

  -- Versionskopian innehåller alla kolumner på regeln.
  INSERT INTO public.page_stage_versions (version, comment, kind, restored_from, rules, changed_views)
  SELECT current_version + 1, nullif(btrim(coalesce(_comment, '')), ''),
    CASE WHEN _restore_version IS NULL THEN 'aktivering' ELSE 'aterstallning' END, _restore_version,
    coalesce((SELECT jsonb_agg(to_jsonb(r) ORDER BY r.priority, r.pattern) FROM public.page_stage_rules r), '[]'::jsonb),
    changed_rows;

  RETURN jsonb_build_object('version', current_version + 1, 'changed_views', changed_rows);
END $function$;