ALTER TABLE public.partner_news ADD COLUMN IF NOT EXISTS ingress text;
COMMENT ON COLUMN public.partner_news.ingress IS 'Redaktionell ingress (1-2 meningar) som visas före partnerns text i summary. Sätts bara via godkänt förslag eller redaktionen.';

CREATE TABLE public.editorial_rewrites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_table text NOT NULL CHECK (source_table IN ('partner_news','knowledge_articles')),
  source_id uuid NOT NULL,
  old_title text,
  proposed_title text NOT NULL,
  proposed_ingress text,
  needs_review boolean NOT NULL DEFAULT false,
  note text,
  status text NOT NULL DEFAULT 'forslag' CHECK (status IN ('forslag','godkand','avvisad')),
  decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (source_table, source_id)
);
CREATE INDEX editorial_rewrites_status_idx ON public.editorial_rewrites (status);
GRANT ALL ON public.editorial_rewrites TO service_role;
ALTER TABLE public.editorial_rewrites ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER editorial_rewrites_updated_at BEFORE UPDATE ON public.editorial_rewrites FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.editorial_rewrites (source_table, source_id, old_title, proposed_title, proposed_ingress, needs_review, note)
SELECT 'partner_news', n.id, n.editorial_title, v.t, v.i, v.r, v.note
FROM (VALUES
 ('3429f975','Dynamics 365 utsett till ledare i tre Gartner Magic Quadrant-rapporter för moln-ERP','Microsoft meddelar att Dynamics 365 placeras som ledare i tre av Gartners rapporter om molnbaserade affärssystem. Uppgiften kommer från Microsoft.',false,NULL),
 ('1e3f7aa9','Supplier Engagement i Dynamics 365 Supply Chain Management samlar leverantörsarbetet','Enligt Microsoft kopplar funktionen ihop leverantörskontakter, inköp och affärsdata och ger en grund för AI-stödda processer.',false,NULL),
 ('ed9501df','Dynamics 365 kan leverera order över bolagsgränser med Distributed Order Management','Microsoft beskriver hur lager kan hämtas från flera juridiska enheter med automatiska koncerninterna transaktioner.',false,NULL),
 ('c42faab4','Dynamics 365 och Power Platform flyttar till en gemensam, löpande roadmap','Microsoft ersätter annonseringarna per release wave med AI at Work-roadmapen, en samlad plats för att följa och planera kommande nyheter.',false,NULL),
 ('e086d028','4PS Construct samlar projekt, ekonomi och service för byggföretag','Enligt 4PS ger lösningen, som bygger på Business Central, realtidsinsyn i projektens marginaler, prognoser och resurser.',false,NULL),
 ('e547857a','Vivictas studie: datakontroll och styrning bromsar AI i nordiska företag','Vivicta och Kairos Future har frågat cirka 340 AI-ansvariga i Finland, Sverige och Norge. Över 40 procent är enligt studien försiktiga med globalt driftade AI-modeller.',false,NULL),
 ('ac4de138','Nexer: AI-satsningar faller på otydliga prioriteringar, inte på tekniken','Nexer beskriver hur de hjälper organisationer att bedöma nuläget, välja vad som är värt att investera i och ta fram en praktisk plan.',false,NULL),
 ('97470bbd','Bemanningsplanering ingår nu i Dynamics 365 Customer Service och Contact Center','Sirocco Group uppmärksammar att workforce engagement management blev allmänt tillgängligt den 30 juni. Enligt Sirocco ingår det i Customer Service Enterprise, Customer Service Premium och Contact Center Voice + Digital utan separat avtal.',false,NULL),
 ('d05e1e1b','Goodfellows Business byter namn till Modia','Partnern får nytt namn, ny webbplats och ny identitet. Enligt Modia är företaget och teamet detsamma.',false,NULL),
 ('e335f746','Bisqo om projektledning: relationerna i teamet avgör lika mycket som systemen','Bisqo beskriver hur starka interna relationer gör det lättare att förstå kundernas behov i projekt med CRM- och affärssystem (ERP).',false,NULL),
 ('b96b3b31','CRMK håller workshop om AI-stödd utveckling i Power Platform den 24 november','Sara Lagerquist, Microsoft MVP, leder en praktisk workshop på DynUG Norges höstkonferens i Oslo om hur GitHub Copilot, agenter och MCP kan användas i Power Platform.',false,NULL),
 ('21cc5cbf','NAB Solutions besökte kunden ScandBook i Falun','NAB Solutions berättar om ett besök hos boktryckeriet ScandBook för att se produktionen på plats.',true,'Märkt kundcase men källan beskriver inget projekt, ingen lösning och inget resultat. Överväg typen nyhet.'),
 ('954e1249','B3 nominerat till fyra priser hos Karriärföretagen','B3 är nominerat till Årets Hederspris och Årets Karriärsida. Pernilla Brolin är nominerad till Årets HR-chef och Årets Employer Branding-person.',false,NULL),
 ('dae22d48','Webbinarium: nyheter i Business Centrals höstrelease 2026','NAB Solutions går igenom ny funktionalitet och AI i höstens release på en timme, den 9 oktober kl. 14.00–15.00 via Teams.',false,NULL),
 ('918f1097','Implema: så väljer du partner för en Dynamics 365-implementation','Implemas guide utgår från att partnern först ska förstå vad verksamheten vill åstadkomma. Därefter prioriteras vad som behövs från start, enligt Jonny Norr på Implema.',false,NULL),
 ('ffe6764b','Seminarium: Kommunals väg till ny CRM-lösning i Dynamics 365 med B3 Elevate','B3 Elevate berättar om resan från förstudie och behovsanalys till ny CRM-lösning och molnflytt. Seminariet hålls den 14 oktober kl. 16.30–18.00 på B3:s kontor i Stockholm.',false,NULL),
 ('369b1b7d','Implema om Frontier Transformation: när AI blir en del av affärssystemet','Implema beskriver Microsofts bild av organisationer där människor och AI-agenter arbetar tillsammans och vad det innebär för affärssystem.',false,NULL),
 ('cccda1fb','Webbinarium: automatisera betalningar och avstämning i Business Central','Modia och Aritma Sweden visar hur Aritma Finance Manager kopplar Business Central till banken. Kostnadsfritt, den 14 oktober kl. 10.00 via Teams.',false,NULL),
 ('2c808437','NAB 25CONF: den dolda kostnaden av manuellt arbete','SmartApps for D365 håller en session på NAB Solutions konferens om hur manuella moment tar tid och skapar fel och sämre beslutsunderlag.',false,NULL),
 ('e0907e7e','Norra Commerce Partner blir partner till kassasystemet POS-ONE','POS-ONE har en kassalösning byggd för Business Central. Norra Commerce Partner ansluter till partnernätverket POS365 med inriktning på nordisk detaljhandel och mode.',false,NULL),
 ('e9e8de4d','The Sirocco Sessions: så gjorde Union Coop lojalitetsprogrammet datadrivet','Sirocco Groups vd Niklas Wikström samtalar med Sanjay Patney på Union Coop. Enligt avsnittet gick bolaget på cirka två år från Excel till ett datadrivet arbetssätt med AI.',false,NULL),
 ('f06b4825','NAB25Conf: Microsofts Anders Risberg om AI och organisationens roll','Enligt Risberg ligger utmaningen mindre i tekniken än i ledarskap, strukturer och förmågan att förändra arbetssätt när AI-agenter tar över fler uppgifter.',false,NULL),
 ('dadd2f6c','Broschyr från 4PS: bättre överblick över byggprojekt och ekonomi','4PS beskriver hur 4PS Construct ska hjälpa ledningen att upptäcka problem tidigare. Broschyren kan laddas ned via inlägget.',false,NULL),
 ('4a982716','Inspelat webbinarium: hur AI förändrar Business Central','Modia samtalar med Microsoft och Upheads Sverige om vad som redan är möjligt i dag och hur utvecklingen ser ut framåt.',false,NULL),
 ('09970f52','Johan Adenmark från NAB Solutions talade om AI på Directions EMEA','På konferensen i Paris följde Johan Adenmark upp förra årets resonemang om hur AI förändrar branschen och arbetssätten.',false,NULL),
 ('6ffb0c06','CRMK: en AI-agent behöver rätt data, ramar och ett tydligt syfte','CRMK listar vad en agent kräver för att göra nytta: data och kontext, instruktioner, integrationer, säkerhet och styrning. Enligt CRMK bör man börja med vilket problem agenten ska lösa.',false,NULL),
 ('8bc1e4b2','Fellowmind: så kommer ni igång med AI-agenter i liten skala','I en video förklarar Fellowminds Pernille Bernth hur organisationer kan börja med en konkret verksamhetsutmaning och bygga vidare med Fellowmind HiveAI.',false,NULL),
 ('af920ad7','NAB25Conf avslutad: NAB Solutions om värdet av att mötas','NAB Solutions sammanfattar konferensen med att relationer, samtal och partnerskap behövs även när AI förändrar verktyg och arbetssätt.',false,NULL),
 ('444ca58f','Implema: AI-agenter ställer nya krav på integrationerna','Enligt Implema räcker det inte att system utbyter data när agenter ska agera över systemgränser. Ämnet stod i fokus på Nordic Integration Summit i Stockholm.',false,NULL),
 ('e0ac3031','HRP samlade säljarbetet i ett CRM med Point Taken','Enligt Point Taken ville HRP arbeta mer systematiskt mellan kontoren med en lösning som var enkel att använda. I dag finns kunddata, säljuppföljning och aktiviteter på ett ställe.',false,'Källan är på norska. Rubrik och ingress är översatta.'),
 ('ca327ac5','CRMK certifierat enligt ISO 27001','Certifieringen gäller informationssäkerhet. Enligt CRMK innebär den ett strukturerat arbetssätt i rådgivning, utveckling, implementation och förvaltning.',false,NULL),
 ('8b78bf2f','B3:s AI-strateg: svenska bolag fastnar i pilotprojekten','Fredrik Dolléus, som leder AI-satsningen på B3, menar i Dagens Teknik att hindren oftare handlar om arbetssätt, kompetens och förändringsledning än om teknik.',false,NULL),
 ('fd7d1d16','Bisqo har infört Business Central hos Pharmaxim','Bisqo meddelar att implementationen av Dynamics 365 Business Central hos Pharmaxim AB är avslutad och att samarbetet fortsätter.',false,NULL),
 ('958f52b4','Implema Talks: så kommer ni igång med bankintegrationer i Dynamics 365','I del 2 av 3 diskuterar Implema hur företag kan börja med ett enda betalningsflöde och bygga vidare mot mer automatiserade ekonomiprocesser.',false,NULL),
 ('902bdf66','Fellowminds agent gör kundorder till säljorder i Dynamics 365','Document to Sales Order Agent läser inkommande order i e-post, PDF och kalkylblad och kontrollerar uppgifterna mot Dynamics 365. Enligt Fellowmind minskar det manuellt arbete.',false,'Källan är på engelska. Rubrik och ingress är översatta.'),
 ('f03e807d','CRMK: kortare väg till offert och kundsvar med Dynamics 365 och AI','CRMK beskriver hur sälj- och kundserviceteam kan minska antalet klick och system, till exempel genom att samla kundens information på ett ställe.',false,NULL),
 ('db65a33a','Norra Commerce Partner: AI i modebranschen kräver sammanhang, inte bara säljdata','Enligt Norra Commerce Partner kan AI ge logiska men felaktiga inköpsförslag om den bara ser rå försäljningsdata.',false,NULL),
 ('21020cce','Bisqo: rätt säljstöd (CRM) ger överblick inför kundmötet','Bisqo beskriver hur samlad kundinformation minskar letande och administration före ett möte.',false,NULL),
 ('ac0fbd51','NAB Solutions: frågor att ställa om affärssystemet vid etablering utomlands','Inlägget tar upp redovisning, valutor, lokala regelverk och om ett nytt bolag i USA eller Europa kan använda samma plattform som övriga organisationen.',false,NULL),
 ('c5502daa','Norra Commerce Partner blir partner till Tasklet Factory för mobil lagerhantering','Tasklet Mobile WMS är byggt för Business Central och låter lagerpersonal arbeta mot affärssystemet via handdator eller mobil, även offline. Enligt inlägget har Tasklet över 2 000 kunder.',false,NULL),
 ('7195f3ee','CRMK startar adventskalender med en AI-agent i huvudrollen','I fyra avsnitt fram till jul låter CRMK en AI-agent berätta om sina misstag för Gustaf Westerlund, grundare av CRMK. Första avsnittet handlar om kod som skrevs för snabbt.',true,'Tunt underlag för en köpare. Överväg att avpublicera eller behålla som lättsam nyhet.'),
 ('76331010','Brookhaven Instruments väljer CRMK för förvaltning av sin CRM-lösning','CRMK har tagit över förvaltningen av Brookhaven Instruments lösning i Dynamics 365 och Power Platform. Enligt CRMK har Brookhaven redan pekat ut manuella moment som kan förenklas.',false,NULL),
 ('5b654465','Fellowmind flyttade Swecons Dynamics 365 och CRM till Volvos tenant','Fellowmind berättar att flytten för Swecon Anläggningsmaskiner är genomförd och beskriver ett kundsamarbete som har byggts över tid.',false,NULL),
 ('4205aeda','Pharmaxim bytte från Navision till Business Central med Bisqo','Enligt Bisqos kundcase testade fem till sex medarbetare hela flödet från inköpsorder till betalning varje dag under de tre sista veckorna före driftsättningen.',false,NULL),
 ('f5217544','Implema om Microsoft Ignite 2026: AI går från att svara till att utföra','Implemas Michel Hedenstjerna kommenterar fyra områden, bland annat att Copilot och Dynamics 365 knyts närmare varandra och att AI-agenter får en mer aktiv roll i affärsprocesserna.',false,NULL)
) AS v(prefix, t, i, r, note)
JOIN public.partner_news n ON n.id::text LIKE v.prefix || '%';