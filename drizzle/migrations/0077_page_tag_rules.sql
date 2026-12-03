CREATE TABLE public.page_tag_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pattern text NOT NULL,
  tags text[] NOT NULL,
  comment text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT page_tag_rules_pattern_check CHECK (left(pattern, 1) IN ('/', '*') AND length(pattern) <= 300),
  CONSTRAINT page_tag_rules_tags_check CHECK (cardinality(tags) > 0 AND tags <@ ARRAY['bc','fscm','sales','marketing','customer_insights','customer_service','field_service','contact_center','project_operations','commerce','hr','crm_allmant','erp_allmant','copilot_ai','copilot_studio','agents','power_platform','power_apps','power_automate','power_bi','fabric','fpaa','integration','isv']::text[])
);
CREATE UNIQUE INDEX page_tag_rules_pattern_key ON public.page_tag_rules (lower(pattern));
GRANT ALL ON public.page_tag_rules TO service_role;
ALTER TABLE public.page_tag_rules ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.page_tag_rule_drafts (LIKE public.page_tag_rules INCLUDING ALL);
GRANT ALL ON public.page_tag_rule_drafts TO service_role;
ALTER TABLE public.page_tag_rule_drafts ENABLE ROW LEVEL SECURITY;

COMMENT ON TABLE public.page_tag_rules IS 'Aktiva produkttaggar per sökvägsmönster (Del E). Alla träffar kombineras. Ändras bara via page_stage_activate.';
COMMENT ON TABLE public.page_tag_rule_drafts IS 'Utkast av taggreglerna. Gäller först efter page_stage_activate.';

ALTER TABLE public.page_stage_versions ADD COLUMN tag_rules jsonb;
COMMENT ON COLUMN public.page_stage_versions.tag_rules IS 'Kopia av taggreglerna i versionen. NULL i versioner från tiden före taggreglerna.';

INSERT INTO public.page_tag_rule_drafts (pattern, tags) VALUES
 ('/businesscentral*', ARRAY['bc']),
 ('/business-central*', ARRAY['bc']),
 ('/nav-till-business-central*', ARRAY['bc']),
 ('/kunskapscenter/businesscentral/*', ARRAY['bc']),
 ('/kunskapscenter/business-central*', ARRAY['bc']),
 ('/jamfor/*business-central*', ARRAY['bc']),
 ('/bc-*', ARRAY['bc']),
 ('/guider/valja-business-central-partner/', ARRAY['bc']),
 ('/dynamics-365-erp-business-central/', ARRAY['bc']),
 ('/artiklar/*business-central*', ARRAY['bc']),
 ('/aktuellt/*business-central*', ARRAY['bc']),
 ('/ai/exempel/bc-*', ARRAY['bc']),
 ('/finance-supply-chain*', ARRAY['fscm']),
 ('/kunskapscenter/financesupplychain/*', ARRAY['fscm']),
 ('/kunskapscenter/finance-supply-chain/', ARRAY['fscm']),
 ('/guider/valja-finance-supply-chain-partner/', ARRAY['fscm']),
 ('/jamfor/*finance-supply-chain*', ARRAY['fscm']),
 ('/ai/exempel/fscm-*', ARRAY['fscm']),
 ('/ai/exempel/finance-*', ARRAY['fscm']),
 ('/d365sales*', ARRAY['sales']),
 ('/d365-sales/', ARRAY['sales']),
 ('/dynamics365-sales/', ARRAY['sales']),
 ('/kunskapscenter/d365sales/*', ARRAY['sales']),
 ('/kunskapscenter/sales/', ARRAY['sales']),
 ('/dynamics-365-sales-partners-sverige/', ARRAY['sales']),
 ('/guider/valja-dynamics-365-sales-partner/', ARRAY['sales']),
 ('/d365marketing*', ARRAY['marketing','customer_insights']),
 ('/d365-marketing/', ARRAY['marketing','customer_insights']),
 ('/customer-insights/', ARRAY['marketing','customer_insights']),
 ('/dynamics365-customer-insights/', ARRAY['marketing','customer_insights']),
 ('/kunskapscenter/d365marketing/*', ARRAY['marketing','customer_insights']),
 ('/dynamics-365-marketing-partners-sverige/', ARRAY['marketing','customer_insights']),
 ('/d365customerservice*', ARRAY['customer_service']),
 ('/d365-customer-service/', ARRAY['customer_service']),
 ('/customer-service/', ARRAY['customer_service']),
 ('/dynamics365-customer-service/', ARRAY['customer_service']),
 ('/kundservicesystem/', ARRAY['customer_service']),
 ('/kunskapscenter/d365customerservice/*', ARRAY['customer_service']),
 ('/kunskapscenter/customer-service/', ARRAY['customer_service']),
 ('/dynamics-365-customer-service-partners-sverige/', ARRAY['customer_service']),
 ('/kundservice-behovsanalys*', ARRAY['customer_service']),
 ('/kravspecifikation-kundservice*', ARRAY['customer_service']),
 ('/kravspecifikation-customer-service/', ARRAY['customer_service']),
 ('/guider/valja-customer-service-field-service-partner/', ARRAY['customer_service','field_service']),
 ('/d365fieldservice*', ARRAY['field_service']),
 ('/d365-field-service/', ARRAY['field_service']),
 ('/field-service/', ARRAY['field_service']),
 ('/dynamics365-field-service/', ARRAY['field_service']),
 ('/faltservicesystem/', ARRAY['field_service']),
 ('/kunskapscenter/d365fieldservice/*', ARRAY['field_service']),
 ('/dynamics-365-field-service-partners-sverige/', ARRAY['field_service']),
 ('/d365contactcenter*', ARRAY['contact_center']),
 ('/d365-contact-center/', ARRAY['contact_center']),
 ('/dynamics365-contact-center/', ARRAY['contact_center']),
 ('/kunskapscenter/d365contactcenter/*', ARRAY['contact_center']),
 ('/dynamics-365-contact-center-partners-sverige/', ARRAY['contact_center']),
 ('/d365projectoperations*', ARRAY['project_operations']),
 ('/d365commerce*', ARRAY['commerce']),
 ('/d365humanresources*', ARRAY['hr']),
 ('/copilot/', ARRAY['copilot_ai']),
 ('/kunskapscenter/copilot/*', ARRAY['copilot_ai']),
 ('/ai/', ARRAY['copilot_ai']),
 ('/ai/*', ARRAY['copilot_ai']),
 ('/aioversikt/', ARRAY['copilot_ai']),
 ('/ai-oversikt/', ARRAY['copilot_ai']),
 ('/ai-readiness*', ARRAY['copilot_ai']),
 ('/ai-mognad*', ARRAY['copilot_ai']),
 ('/dynamics-365-ai-copilot-partners-sverige/', ARRAY['copilot_ai']),
 ('/artiklar/*copilot*', ARRAY['copilot_ai']),
 ('/artiklar/ai-*', ARRAY['copilot_ai']),
 ('/aktuellt/*copilot*', ARRAY['copilot_ai']),
 ('/agents/', ARRAY['agents','copilot_ai']),
 ('/kunskapscenter/agents/*', ARRAY['agents','copilot_ai']),
 ('/artiklar/*agent*', ARRAY['agents','copilot_ai']),
 ('/aktuellt/*agent*', ARRAY['agents','copilot_ai']),
 ('/ai/exempel/*agent*', ARRAY['agents']),
 ('*copilot-studio*', ARRAY['copilot_studio']),
 ('/kunskapscenter/agents/bygg-och-anpassa-egna-agenter/', ARRAY['copilot_studio']),
 ('*power-platform*', ARRAY['power_platform']),
 ('*power-apps*', ARRAY['power_platform','power_apps']),
 ('*power-automate*', ARRAY['power_platform','power_automate']),
 ('*power-bi*', ARRAY['power_bi']),
 ('*fabric*', ARRAY['fabric']),
 ('*budget*', ARRAY['fpaa']),
 ('*prognos*', ARRAY['fpaa']),
 ('*integration*', ARRAY['integration']),
 ('/isv/produkt/*', ARRAY['isv']),
 ('/isv-profil/*', ARRAY['isv']),
 ('/customer-engagement/tillagg*', ARRAY['isv']),
 ('/business-central/tillagg*', ARRAY['isv']),
 ('/business-central-tillagg/', ARRAY['isv']),
 ('/kunskapscenter/business-central-tillagg*', ARRAY['isv']),
 ('/kunskapscenter/dynamics-365-tillagg*', ARRAY['isv']),
 ('/kunskapscenter/businesscentral/tillagg-*', ARRAY['isv']),
 ('/kunskapscenter/businesscentral/isv-tillaggsapplikationer/', ARRAY['isv']),
 ('/compare/*', ARRAY['isv']),
 ('/affarssystem/', ARRAY['erp_allmant']),
 ('/affarssystem/*', ARRAY['erp_allmant']),
 ('/erp/', ARRAY['erp_allmant']),
 ('/ERPbehovsanalys*', ARRAY['erp_allmant']),
 ('/kravspecifikation/', ARRAY['erp_allmant']),
 ('/kravspecifikation/resultat/', ARRAY['erp_allmant']),
 ('/kravspecifikation-erp/', ARRAY['erp_allmant']),
 ('/guider/kravspecifikation-affarssystem/', ARRAY['erp_allmant']),
 ('/erp-koparguiden-2026/', ARRAY['erp_allmant']),
 ('/artiklar/*affarssystem*', ARRAY['erp_allmant']),
 ('/crm/', ARRAY['crm_allmant']),
 ('/crm/*', ARRAY['crm_allmant']),
 ('/CRMbehovsanalys*', ARRAY['crm_allmant']),
 ('/kravspecifikation-sales*', ARRAY['crm_allmant','sales']),
 ('/kravspecifikation-marketing*', ARRAY['crm_allmant','marketing','customer_insights']),
 ('/guider/kravspecifikation-crm/', ARRAY['crm_allmant']),
 ('/crm-koparguiden-2026/', ARRAY['crm_allmant']),
 ('/dynamics-365-crm-partners-sverige/', ARRAY['crm_allmant']),
 ('/dynamics-365-customer-engagement-crm/', ARRAY['crm_allmant']),
 ('/jamfor/dynamics-365-vs-salesforce/', ARRAY['crm_allmant']);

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
  DELETE FROM public.page_tag_rule_drafts WHERE id IS NOT NULL;
  INSERT INTO public.page_tag_rule_drafts
  SELECT (jsonb_populate_record(NULL::public.page_tag_rule_drafts, to_jsonb(r))).*
  FROM public.page_tag_rules r;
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
  restored_tags jsonb;
  defaults jsonb;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('page_stage_activate'));
  SELECT coalesce(max(version), 0) INTO current_version FROM public.page_stage_versions;

  IF _restore_version IS NOT NULL THEN
    SELECT rules, tag_rules INTO restored_rules, restored_tags FROM public.page_stage_versions WHERE version = _restore_version;
    IF restored_rules IS NULL THEN
      RAISE EXCEPTION 'page_stage_activate: okänd version %', _restore_version;
    END IF;
    defaults := public.page_stage_column_defaults('public.page_stage_rule_drafts'::regclass);
    DELETE FROM public.page_stage_rule_drafts WHERE id IS NOT NULL;
    -- Kolumner som saknas i en äldre versionskopia får tabellens standardvärde.
    INSERT INTO public.page_stage_rule_drafts
    SELECT (jsonb_populate_record(NULL::public.page_stage_rule_drafts, defaults || e)).*
    FROM jsonb_array_elements(restored_rules) e;

    -- Taggreglerna följer versionen. Versioner från tiden före taggreglerna lämnar de aktiva taggreglerna orörda.
    DELETE FROM public.page_tag_rule_drafts WHERE id IS NOT NULL;
    IF restored_tags IS NOT NULL THEN
      defaults := public.page_stage_column_defaults('public.page_tag_rule_drafts'::regclass);
      INSERT INTO public.page_tag_rule_drafts
      SELECT (jsonb_populate_record(NULL::public.page_tag_rule_drafts, defaults || e)).*
      FROM jsonb_array_elements(restored_tags) e;
    ELSE
      INSERT INTO public.page_tag_rule_drafts
      SELECT (jsonb_populate_record(NULL::public.page_tag_rule_drafts, to_jsonb(r))).*
      FROM public.page_tag_rules r;
    END IF;
  END IF;

  -- Utkastet blir den aktiva regeluppsättningen (kolumnerna matchas på namn).
  DELETE FROM public.page_stage_rules WHERE id IS NOT NULL;
  INSERT INTO public.page_stage_rules
  SELECT (jsonb_populate_record(NULL::public.page_stage_rules, to_jsonb(d))).*
  FROM public.page_stage_rule_drafts d;

  DELETE FROM public.page_tag_rules WHERE id IS NOT NULL;
  INSERT INTO public.page_tag_rules
  SELECT (jsonb_populate_record(NULL::public.page_tag_rules, to_jsonb(d))).*
  FROM public.page_tag_rule_drafts d;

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

  -- Versionskopian innehåller alla kolumner på stadie- och taggreglerna.
  INSERT INTO public.page_stage_versions (version, comment, kind, restored_from, rules, tag_rules, changed_views)
  SELECT current_version + 1, nullif(btrim(coalesce(_comment, '')), ''),
    CASE WHEN _restore_version IS NULL THEN 'aktivering' ELSE 'aterstallning' END, _restore_version,
    coalesce((SELECT jsonb_agg(to_jsonb(r) ORDER BY r.priority, r.pattern) FROM public.page_stage_rules r), '[]'::jsonb),
    coalesce((SELECT jsonb_agg(to_jsonb(t) ORDER BY t.pattern) FROM public.page_tag_rules t), '[]'::jsonb),
    changed_rows;

  RETURN jsonb_build_object('version', current_version + 1, 'changed_views', changed_rows);
END $function$;

REVOKE EXECUTE ON FUNCTION public.page_stage_activate(text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.page_stage_activate(text, integer) TO service_role;
REVOKE EXECUTE ON FUNCTION public.page_stage_reset_draft() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.page_stage_reset_draft() TO service_role;