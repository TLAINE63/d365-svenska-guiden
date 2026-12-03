CREATE TABLE public.page_stage_rule_drafts (LIKE public.page_stage_rules INCLUDING ALL);
GRANT ALL ON public.page_stage_rule_drafts TO service_role;
ALTER TABLE public.page_stage_rule_drafts ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.page_stage_versions (
  version integer PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  comment text,
  kind text NOT NULL DEFAULT 'aktivering' CHECK (kind IN ('utgangslage', 'aktivering', 'aterstallning')),
  restored_from integer,
  rules jsonb NOT NULL,
  changed_views integer NOT NULL DEFAULT 0
);
GRANT ALL ON public.page_stage_versions TO service_role;
ALTER TABLE public.page_stage_versions ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.page_stage_visit_history (
  visit_id uuid NOT NULL,
  version integer NOT NULL,
  stage text NOT NULL,
  PRIMARY KEY (visit_id, version)
);
CREATE INDEX page_stage_visit_history_version_idx ON public.page_stage_visit_history (version);
GRANT ALL ON public.page_stage_visit_history TO service_role;
ALTER TABLE public.page_stage_visit_history ENABLE ROW LEVEL SECURITY;

COMMENT ON TABLE public.page_stage_rule_drafts IS 'Utkast (arbetskopia) av stadiereglerna. Gäller först efter page_stage_activate.';
COMMENT ON TABLE public.page_stage_versions IS 'En rad per aktivering av stadiereglerna, med kopia av alla regler.';
COMMENT ON TABLE public.page_stage_visit_history IS 'Stadium en sidvisning hade under en regelversion, sparat innan omräkningen ändrade det.';

INSERT INTO public.page_stage_rule_drafts (id, pattern, stage, priority, comment, active, created_at, updated_at)
SELECT id, pattern, stage, priority, comment, active, created_at, updated_at FROM public.page_stage_rules;

INSERT INTO public.page_stage_versions (version, comment, kind, rules)
SELECT 1, 'Utgångsläge före versionshantering', 'utgangslage',
  coalesce(jsonb_agg(jsonb_build_object('id', id, 'pattern', pattern, 'stage', stage, 'priority', priority, 'comment', comment, 'active', active) ORDER BY priority, pattern), '[]'::jsonb)
FROM public.page_stage_rules;

CREATE OR REPLACE FUNCTION public.page_stage_path_views(_days integer)
RETURNS jsonb
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT coalesce(jsonb_agg(jsonb_build_object('path', p.path, 'views', p.n)), '[]'::jsonb)
  FROM (
    SELECT public.page_stage_normalize(page_path) AS path, count(*) AS n
    FROM public.visitor_analytics
    WHERE visited_at > now() - make_interval(days => least(greatest(_days, 1), 365))
    GROUP BY 1
  ) p
$function$;

CREATE OR REPLACE FUNCTION public.page_stage_reset_draft()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  DELETE FROM public.page_stage_rule_drafts WHERE id IS NOT NULL;
  INSERT INTO public.page_stage_rule_drafts (id, pattern, stage, priority, comment, active, created_at, updated_at)
  SELECT id, pattern, stage, priority, comment, active, created_at, updated_at FROM public.page_stage_rules;
END $function$;

CREATE OR REPLACE FUNCTION public.page_stage_activate(_comment text DEFAULT NULL, _restore_version integer DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  current_version integer;
  changed_rows integer;
  restored_rules jsonb;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('page_stage_activate'));
  SELECT coalesce(max(version), 0) INTO current_version FROM public.page_stage_versions;

  IF _restore_version IS NOT NULL THEN
    SELECT rules INTO restored_rules FROM public.page_stage_versions WHERE version = _restore_version;
    IF restored_rules IS NULL THEN
      RAISE EXCEPTION 'page_stage_activate: okänd version %', _restore_version;
    END IF;
    DELETE FROM public.page_stage_rule_drafts WHERE id IS NOT NULL;
    INSERT INTO public.page_stage_rule_drafts (id, pattern, stage, priority, comment, active)
    SELECT r.id, r.pattern, r.stage, r.priority, r.comment, r.active
    FROM jsonb_to_recordset(restored_rules) AS r(id uuid, pattern text, stage text, priority integer, comment text, active boolean);
  END IF;

  -- Utkastet blir den aktiva regeluppsättningen.
  DELETE FROM public.page_stage_rules WHERE id IS NOT NULL;
  INSERT INTO public.page_stage_rules (id, pattern, stage, priority, comment, active, created_at, updated_at)
  SELECT id, pattern, stage, priority, comment, active, created_at, updated_at FROM public.page_stage_rule_drafts;

  -- Spara tidigare stadium per sidvisning med versionsnummer och räkna sedan om.
  WITH m AS (
    SELECT x.path, public.page_stage_for_path(x.path) AS new_stage
    FROM (SELECT DISTINCT public.page_stage_normalize(page_path) AS path FROM public.visitor_analytics) x
  ),
  ch AS (
    SELECT v.id AS visit_id, v.stage AS old_stage, m.new_stage
    FROM public.visitor_analytics v
    JOIN m ON m.path = public.page_stage_normalize(v.page_path)
    WHERE v.stage IS DISTINCT FROM m.new_stage
  ),
  h AS (
    INSERT INTO public.page_stage_visit_history (visit_id, version, stage)
    SELECT ch.visit_id, current_version, ch.old_stage FROM ch WHERE ch.old_stage IS NOT NULL
    ON CONFLICT DO NOTHING
  )
  UPDATE public.visitor_analytics v SET stage = ch.new_stage FROM ch WHERE v.id = ch.visit_id;
  GET DIAGNOSTICS changed_rows = ROW_COUNT;

  INSERT INTO public.page_stage_versions (version, comment, kind, restored_from, rules, changed_views)
  SELECT current_version + 1, nullif(btrim(coalesce(_comment, '')), ''),
    CASE WHEN _restore_version IS NULL THEN 'aktivering' ELSE 'aterstallning' END, _restore_version,
    coalesce((SELECT jsonb_agg(jsonb_build_object('id', id, 'pattern', pattern, 'stage', stage, 'priority', priority, 'comment', comment, 'active', active) ORDER BY priority, pattern) FROM public.page_stage_rules), '[]'::jsonb),
    changed_rows;

  RETURN jsonb_build_object('version', current_version + 1, 'changed_views', changed_rows);
END $function$;

REVOKE EXECUTE ON FUNCTION public.page_stage_path_views(integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.page_stage_reset_draft() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.page_stage_activate(text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.page_stage_path_views(integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.page_stage_reset_draft() TO service_role;
GRANT EXECUTE ON FUNCTION public.page_stage_activate(text, integer) TO service_role;