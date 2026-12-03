-- Standardvärden för en tabells kolumner som jsonb, så att äldre versionskopior kan återställas även när kolumner har tillkommit.
CREATE OR REPLACE FUNCTION public.page_stage_column_defaults(_table regclass)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  expr text;
  result jsonb;
BEGIN
  SELECT string_agg(format('%L, %s', a.attname, pg_get_expr(d.adbin, d.adrelid)), ', ')
  INTO expr
  FROM pg_attribute a
  JOIN pg_attrdef d ON d.adrelid = a.attrelid AND d.adnum = a.attnum
  WHERE a.attrelid = _table AND a.attnum > 0 AND NOT a.attisdropped;
  IF expr IS NULL THEN RETURN '{}'::jsonb; END IF;
  EXECUTE 'SELECT jsonb_build_object(' || expr || ')' INTO result;
  RETURN result;
END $function$;

CREATE OR REPLACE FUNCTION public.page_stage_reset_draft()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  DELETE FROM public.page_stage_rule_drafts WHERE id IS NOT NULL;
  -- Kolumnerna matchas på namn, så nya kolumner följer med utan ändring här.
  INSERT INTO public.page_stage_rule_drafts
  SELECT (jsonb_populate_record(NULL::public.page_stage_rule_drafts, to_jsonb(r))).*
  FROM public.page_stage_rules r;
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

  -- Versionskopian innehåller alla kolumner på regeln.
  INSERT INTO public.page_stage_versions (version, comment, kind, restored_from, rules, changed_views)
  SELECT current_version + 1, nullif(btrim(coalesce(_comment, '')), ''),
    CASE WHEN _restore_version IS NULL THEN 'aktivering' ELSE 'aterstallning' END, _restore_version,
    coalesce((SELECT jsonb_agg(to_jsonb(r) ORDER BY r.priority, r.pattern) FROM public.page_stage_rules r), '[]'::jsonb),
    changed_rows;

  RETURN jsonb_build_object('version', current_version + 1, 'changed_views', changed_rows);
END $function$;

REVOKE EXECUTE ON FUNCTION public.page_stage_column_defaults(regclass) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.page_stage_column_defaults(regclass) TO service_role;
REVOKE EXECUTE ON FUNCTION public.page_stage_reset_draft() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.page_stage_activate(text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.page_stage_reset_draft() TO service_role;
GRANT EXECUTE ON FUNCTION public.page_stage_activate(text, integer) TO service_role;