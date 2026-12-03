CREATE TABLE public.page_stage_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pattern text NOT NULL,
  stage text NOT NULL CHECK (stage IN ('1','2','3','4','5','6','7','efter','partner','neutral')),
  priority integer NOT NULL DEFAULT 1000,
  comment text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT page_stage_rules_pattern_check CHECK (left(pattern, 1) = '/' AND length(pattern) <= 300)
);
CREATE UNIQUE INDEX page_stage_rules_pattern_key ON public.page_stage_rules (lower(pattern));
CREATE INDEX page_stage_rules_priority_idx ON public.page_stage_rules (priority);

GRANT SELECT ON public.page_stage_rules TO anon, authenticated;
GRANT ALL ON public.page_stage_rules TO service_role;
ALTER TABLE public.page_stage_rules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Active stage rules are readable" ON public.page_stage_rules FOR SELECT TO anon, authenticated USING (active);

CREATE TRIGGER page_stage_rules_updated_at BEFORE UPDATE ON public.page_stage_rules
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.page_stage_rules (pattern, stage, priority) VALUES
('/partnerprogram/*','partner',10), ('/partnerprogram/','partner',20), ('/isvprogram/','partner',30), ('/partnernytt/','partner',40), ('/partnerstatistik/','partner',50), ('/','neutral',60), ('/kunskapscenter/','neutral',70), ('/guider/','neutral',80), ('/upphandlingsguiden/','neutral',90), ('/om-*','neutral',100), ('/kontakt/','neutral',110), ('/dataskydd/','neutral',120), ('/friskrivning/','neutral',130), ('/agande-och-intressen/','neutral',140), ('/lankar-till-d365/','neutral',150), ('/partners-sitemap/','neutral',160), ('/qa/','neutral',170), ('/fraga/','neutral',180), ('/konto/','neutral',190), ('/konto/*','neutral',200), ('/admin/*','neutral',210), ('/aktuellt/*migrering*','3',220), ('/aktuellt/*','1',230), ('/artiklar/copilot-*','1',240), ('/artiklar/*work-iq*','1',250), ('/artiklar/*frontier-firm*','1',260), ('/artiklar/*owned-intelligence*','1',270), ('/artiklar/*ai-skiftet*','1',280), ('/artiklar/*release-wave*','1',290), ('/artiklar/*flyttar-in-i-copilot*','1',300), ('/kunskapscenter/agents/*','1',310), ('/kunskapscenter/copilot/*','1',320), ('/copilot/','1',330), ('/ai/','1',340), ('/ai/exempel/','1',350), ('/agents/','1',360), ('/aioversikt/','1',370), ('/webinar/','1',380), ('/webinar/*','1',390), ('/events/','1',400), ('/events/*','1',410), ('/d365-inside/','1',420), ('/vad-ar-dynamics-365/','2',430), ('/kunskapscenter/video/*','2',440), ('/ai-readiness/','2',450), ('/artiklar/ai-i-erp-riskbild/','2',460), ('/systemkollen/','2',470), ('/nav-till-business-central/','3',480), ('/second-opinion/','7',490), ('/befintlig-kund/','efter',500), ('/guider/byta-dynamics-partner/','efter',510), ('/guider/dynamics-365-support-forvaltning/','efter',520), ('/guider/optimera-dynamics-365/','efter',530), ('/guider/budget-prognos-planering-dynamics-365/','efter',540), ('/valjdynamics365partner/','6',550), ('/guider/valja-*','6',560), ('/alla-d365-partners/','6',570), ('/partners-per-bransch/','6',580), ('/*-partners-sverige/','6',590), ('/dynamics-365-partners-in-sweden/','6',600), ('/partner/*','6',610), ('/basic/*','6',620), ('/jamfor-partners/','6',630), ('/kompetens/','6',640), ('/forfragan/','6',650), ('/kunskapscenter/partners/','6',660), ('/kunskapscenter/businesscentral/valja-partner/','6',670), ('/artiklar/partnervalet-*','6',680), ('/artiklar/valja-affarssystem-och-partner/','6',690), ('/artiklar/ai-sok-dynamics-365-partners/','6',700), ('/artiklar/vivicta-dynamics-365-partner/','6',710), ('/artiklar/affarssystem-bygg-installation/','6',720), ('/jamfor/*','5',730), ('/priser/','5',740), ('/kostnad/','5',750), ('/implementationskalkylator/','5',760), ('/kunskapscenter/businesscentral/licenser-priser/','5',770), ('/*/matchningstest/','5',780), ('/isv/produkt/*','5',790), ('/business-central/tillagg/*','5',800), ('/customer-engagement/tillagg/*','5',810), ('/kunskapscenter/business-central-tillagg/','5',820), ('/kunskapscenter/dynamics-365-tillagg/','5',830), ('/kunskapscenter/businesscentral/tillagg-*','5',840), ('/kunskapscenter/businesscentral/isv-tillaggsapplikationer/','5',850), ('/kom-igang/','4',860), ('/ERPbehovsanalys/','4',870), ('/CRMbehovsanalys/','4',880), ('/kundservice-behovsanalys/','4',890), ('/kravspecifikation*','4',900), ('/guider/kravspecifikation-*','4',910), ('/beslutsmognad/','4',920), ('/verksamhetsvardering/','4',930), ('/*/roi-kalkylator/','4',940), ('/affarssystem/','4',950), ('/crm/','4',960), ('/businesscentral/','4',970), ('/finance-supply-chain/','4',980), ('/d365*/','4',990), ('/kundservicesystem/','4',1000), ('/faltservicesystem/','4',1010), ('/kunskapscenter/*','4',1020), ('/branscher/*','4',1030), ('/artiklar/dynamics-365-*','4',1040), ('/artiklar/affarssystem-*','4',1050), ('/artiklar/branschkunskap-konkurrensfordelen/','4',1060);

CREATE OR REPLACE FUNCTION public.page_stage_normalize(_path text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE WHEN right(p, 1) = '/' THEN p ELSE p || '/' END
  FROM (
    SELECT CASE WHEN left(q, 1) = '/' THEN q ELSE '/' || q END AS p
    FROM (SELECT lower(btrim(split_part(split_part(coalesce(_path, ''), '?', 1), '#', 1))) AS q) a
  ) b
$$;

CREATE OR REPLACE FUNCTION public.page_stage_for_path(_path text)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce((
    SELECT r.stage FROM public.page_stage_rules r
    WHERE r.active
      AND public.page_stage_normalize(_path) LIKE replace(replace(replace(replace(lower(btrim(r.pattern)), '\', '\\'), '%', '\%'), '_', '\_'), '*', '%')
    ORDER BY r.priority, r.pattern
    LIMIT 1
  ), 'omarkt')
$$;
REVOKE EXECUTE ON FUNCTION public.page_stage_for_path(text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.page_stage_for_path(text) TO service_role;

ALTER TABLE public.visitor_analytics ADD COLUMN stage text;

CREATE OR REPLACE FUNCTION public.visitor_analytics_set_stage()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  NEW.stage := public.page_stage_for_path(NEW.page_path);
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.visitor_analytics_set_stage() FROM public, anon, authenticated;

CREATE TRIGGER visitor_analytics_set_stage BEFORE INSERT ON public.visitor_analytics
  FOR EACH ROW EXECUTE FUNCTION public.visitor_analytics_set_stage();

UPDATE public.visitor_analytics v SET stage = s.stage
FROM (
  SELECT page_path, public.page_stage_for_path(page_path) AS stage
  FROM (SELECT DISTINCT page_path FROM public.visitor_analytics WHERE visited_at > now() - interval '90 days') d
) s
WHERE v.page_path = s.page_path AND v.visited_at > now() - interval '90 days';

CREATE OR REPLACE FUNCTION public.page_stage_distribution(_days integer)
RETURNS TABLE(stage text, views bigint) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.page_stage_for_path(p.path) AS stage, sum(p.n)::bigint AS views
  FROM (
    SELECT public.page_stage_normalize(page_path) AS path, count(*) AS n
    FROM public.visitor_analytics
    WHERE visited_at > now() - make_interval(days => least(greatest(_days, 1), 365))
    GROUP BY 1
  ) p
  GROUP BY 1
$$;
REVOKE EXECUTE ON FUNCTION public.page_stage_distribution(integer) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.page_stage_distribution(integer) TO service_role;

CREATE OR REPLACE FUNCTION public.page_stage_unmarked(_days integer)
RETURNS TABLE(path text, views bigint) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.path, p.n::bigint AS views
  FROM (
    SELECT public.page_stage_normalize(page_path) AS path, count(*) AS n
    FROM public.visitor_analytics
    WHERE visited_at > now() - make_interval(days => least(greatest(_days, 1), 365))
    GROUP BY 1
  ) p
  WHERE public.page_stage_for_path(p.path) = 'omarkt'
  ORDER BY p.n DESC, p.path
  LIMIT 300
$$;
REVOKE EXECUTE ON FUNCTION public.page_stage_unmarked(integer) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.page_stage_unmarked(integer) TO service_role;