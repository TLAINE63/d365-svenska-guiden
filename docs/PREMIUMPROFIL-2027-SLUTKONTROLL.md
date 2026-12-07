# Premiumprofil 2027: slutkontroll före publicering

Genomförd 2026-12-07. Inga partneruppgifter, ingen matchning, ingen rankning, inga Grundprofiler, inget CRM och inga externa datavyer har ändrats. Publiceringen väntar på Thomas godkännande.

## 1. Premiumprofiler

Alla 20 Premiumprofiler använder den gemensamma designen. De sju tidigare publicerade är oförändrade. De 13 återstående är granskade i den här kontrollen (avsnitt 5).

Alla 13 är klara för publicering. Texus och United Hours publiceras enligt Thomas beslut 2026-12-08, se avsnitt 2.

## 2. Kvarvarande datagap och beslut

| Fråga | Läge |
| --- | --- |
| Texus och United Hours | Produktområde och bransch är inlagda av d365.se på Thomas uppdrag. Ingen av dem har lämnat uppgifter via sin profileringslänk, men profilen säger "Uppgifterna kommer från partnern" och "Branscherna är partnerns egna val", och båda står som Verifierad. Registret har ingen uppgift om vem som lagt in ett värde, så sidan kan inte avgöra det själv. Thomas beslut 2026-12-08: publicera och be partnerna bekräfta i efterhand. Formuleringarna stämmer först när de har bekräftat. |
| Columbus, Vivicta, Bisqo | Rättat efter Thomas beslut 2026-12-08: "distribution" är bytt mot livsmedel och CRM är tillagt (Columbus), "energi" mot offentlig sektor (Vivicta) och "Power Platform" är borttaget (Bisqo). Allt som nämns är registrerat av partnern. |
| AI-sammanställda styrketexter | 11 partner har texter märkta som AI-sammanställda. De visas med källraden "Sammanställt av d365.se med AI-stöd" tills partnern har godkänt dem. |
| Sammanfattning av publika källor | Avsnittet "Innehåll från publika källor" (fanns före Premiumprofil 2027) visar en AI-sammanfattning av partnerns webbplats, bland annat observerad målgrupp och geografi. Det är märkt som obekräftat och används inte i filtrering eller matchning. Länktexterna är adressfragment ("update golfen 2025"). Thomas avgör om avsnittet ska ligga kvar på Premiumprofiler. |
| Förvald geografi | En partner utan registrerad geografi behandlas som "Sverige" i sökningen. Det gäller ingen av de 20 i dag och är inte ändrat, eftersom det är del av matchningen. |
| United Hours | Ingen kontaktväg registrerad. Knappen heter "Kontakt via d365.se". |
| Egna köparfrågor | De 13 senaste profilerna visar bara de allmänna frågorna. |

## 3. Partnerns profileringslänk som primär källa

Bekräftat. Premiumprofilen har ingen egen uppsättning partneruppgifter. Allt nedan läses ur partnerregistret, samma rader som profileringslänken skriver till.

| Uppgift | Fält i registret |
| --- | --- |
| Produktområden och applikationer | `applications`, nycklarna `bc`, `fsc`, `sales`, `service`, `crm` i `product_filters` |
| Fokusbranscher per produktområde | `product_filters.<område>.industries` (högst tre visas) |
| Kundstorlek | `product_filters.<område>.companySize` |
| Omsättningsintervall | `product_filters.<område>.revenue` |
| Geografisk räckvidd och kontor | `product_filters.<område>.geography`, `geography`, `office_cities` |
| Kompetenser | `product_filters.<område>.keyPoints`, `whyChoose`, `productDescription`, `key_differentiators`, utökade kompetenser, `ai_profile` |
| Leveransmodell, support och förvaltning | `product_filters.<område>.deliveryProfile`, `delivery_profile`, produktprofilerna i partnermastermodellen |
| Egna lösningar | `industry_apps` |
| Kontaktpersoner | huvudkontakt och kontakt per produktområde i registret, visas först vid klick |
| Kundreferenser | `product_filters.<område>.customerExamples`, `customerCaseLinks` |
| Informationsstatus | `information_status`, `information_verified_at` (sätts bara manuellt) |

Det som ligger fast i presentationen är enbart d365.se:s redaktionella material: rubrik, ingress och tre punkter i inledningen, bilder, färger, köparfrågor och Bisqos två paketerade erbjudanden med källänk. Inget av det läses av filtrering, jämförelse eller matchning.

### Avvikelser som hittades och rättades i den här kontrollen

1. **Produktsidornas metabeskrivningar var fasta texter.** De 11 egna produktsidorna hade titel och beskrivning med branschnamn inskrivna i en fil. De hade inte följt med när partnern ändrade bransch, och två av dem lovade "Se kunder" trots att området saknar registrerade kunder. Nu byggs titel och beskrivning vid varje visning och varje förrendering ur partnerns egna produktvisa uppgifter. Filen anger bara vilka adresser som är egna sidor.
2. **Tom del med fel källrad.** Texus och United Hours visade rubriken "Det här utmärker ..." med källraden "Partnerns egen beskrivning" utan någon text. Delen heter nu "Applikationer inom F&SCM" och har ingen källrad när partnern inte lämnat någon egen text.
3. **Söktjänster aviserades vid varje bygge.** Aviseringen till Bing och andra låg i byggsteget och gick därför iväg även när sajten bara byggdes för kontroll. Den är borttagen ur bygget. Aviseringen sköts nu enbart av den dagliga körningen 03:00 UTC, som läser sajtkartan på den publicerade sajten och därför bara kan anmäla det som faktiskt är publicerat.

## 4. Dynamisk uppdatering

Testet gjordes utan att röra registret: i en testwebbläsare byttes svaret från partnerregistret ut för en partner (Nexer, Business Central: bransch ändrad till Finans & Försäkring, omsättning till 100–499 MSEK). Samma sidor kördes först utan ändring som kontroll.

| Yta | Resultat |
| --- | --- |
| Premiumprofilen | Fokusbranscher och omsättning visade de nya värdena, de gamla försvann |
| Produktspecifik profil | Samma, och metabeskrivningen ändrades till "med fokus på Finans & Försäkring" |
| Partnerfiltreringen | Business Central + Finans & Försäkring gick från 1 till 2 partner, Nexer kom med |
| Partnerjämförelsen | Den nya branschen visades för Nexer |
| Min plan | Sparad partner visas ur registret; planen sparar bara vilken partner som valts |
| AI-baserad behovsmatchning | Granskad i koden: funktionen hämtar partneruppgifterna ur registret vid varje körning och tar inte emot uppgifter från webbläsaren. Inte provkörd, eftersom ett skarpt anrop inte kan matas med simulerade uppgifter. |
| Externa datavyer (businesscentral.se) | Granskad: vyn läser registret direkt, och profileringslänken skriver till samma tabeller. Ingen ändring gjord. |
| SEO-metadata och förrenderat innehåll | Byggs ur en ögonblicksbild av registret som hämtas vid varje publicering. Visas för sökmotorer först efter nästa publicering. Besökare ser ändringen direkt. |

Konsekvens att känna till: mellan två publiceringar kan sökmotorer se äldre uppgifter än besökare. Sajten publiceras inte automatiskt när en partner ändrar sina uppgifter.

### Redaktionella texter som kan bli inaktuella

Rubrik, ingress och tre punkter i inledningen följer inte med automatiskt. Kontrollen `bun scripts/check-editorial-partner-copy.ts` jämför dem med registret och listar ord om produkt, bransch, geografi och antal kontor som saknar stöd. Den ändrar ingenting och körs för hand, lämpligen inför varje publicering. Resultat i dag:

- Texus: falsk träff ("Konsultbolag" beskriver Texus självt)

Columbus, Vivicta och Bisqo gav träffar före rättningen och ger inga nu. Övriga profiler: inga träffar. Kontrollen bygger på en ordlista och fångar inte omskrivningar, så den ersätter inte en genomläsning.

## 5. Visuell kontroll, dator och mobil

Alla 13 profiler öppnades på dator (1280 px) och mobil (390 px) och gicks igenom uppifrån och ned automatiskt. Sidornas inledning granskades dessutom i bild för Texus, United Hours och Update Affärssystem.

| Kontroll | Resultat, 13 profiler × 2 bredder |
| --- | --- |
| Logotyp och inledningsbild | Visas på alla |
| Trasiga bilder | Inga |
| Tomma sektioner | Inga (en tom del hos Texus och United Hours rättad, se avsnitt 3) |
| Sidan håller sig inom skärmens bredd | Ja, alla |
| Platshållare eller teknisk text | Inga |
| Verifieringsmärke och källrader | Visas på alla |
| Spara i Min plan, Jämför partner, rådgivning | Finns på alla |
| Direktkontakt | "Kontakta partner" på 12, "Kontakt via d365.se" på United Hours |
| Fel i webbläsaren | Inga som rör profilen |

Texus och United Hours har korta profiler (sex respektive fem avsnitt) eftersom saknade uppgifter döljs. Inte granskat: varje avsnitt i bild för alla 13, och kontaktformulären skickades inte.

Grundprofilerna är inte ändrade: ingen fil för dem är rörd och alla 139 förrenderades som tidigare.

## 6. SEO-tabell över produktadresserna

Det finns 32 produktadresser, inte 25: 28 hos de 20 Premiumpartnerna och 4 hos Cepheo och Caridea IT, som är publicerade utan Premium. Uppgifterna nedan är avlästa ur de förrenderade sidorna efter bygget.

Regel för egen sida: partnern har flera produktområden och området har eget innehåll (egen beskrivning eller minst tre egna kunder och kundcase). Med ett enda produktområde är produktadressen en dubblett av huvudprofilen.

| Partner | Område | Status | Motivering | Unikt innehåll | I sitemap | Förrenderat | Canonical |
|---|---|---|---|---|---|---|---|
| 4PS Construction Software AB | Business Central | Följer huvudprofilen | Ett enda produktområde: innehållet är detsamma som huvudprofilens, en egen sida vore en dubblett. | 265 tecken beskrivning, 1 branscher, 5 kunder, 1 kundcase | Nej | Ja | `/partner/4ps-sweden/` |
| adbriq | Business Central | Följer huvudprofilen | Ett enda produktområde: innehållet är detsamma som huvudprofilens, en egen sida vore en dubblett. | 707 tecken beskrivning, 2 branscher, 1 kunder, 1 kundcase | Nej | Ja | `/partner/adbriq/` |
| B3 Elevate | CRM | Följer huvudprofilen | Ett enda produktområde: innehållet är detsamma som huvudprofilens, en egen sida vore en dubblett. | 750 tecken beskrivning, 1 branscher, 0 kunder, 0 kundcase | Nej | Ja | `/partner/b3-elevate/` |
| Bisqo AB | Business Central | Följer huvudprofilen | Ett enda produktområde: innehållet är detsamma som huvudprofilens, en egen sida vore en dubblett. | 286 tecken beskrivning, 2 branscher, 2 kunder, 0 kundcase | Nej | Ja | `/partner/bisqo/` |
| Caridea IT | Business Central | Följer huvudprofilen | Publicerad profil utan Premium: ingår inte i urvalet. | 0 tecken beskrivning, 2 branscher, 0 kunder, 0 kundcase | Nej | Ja | `/partner/caridea-it/` |
| Cepheo | Business Central | Följer huvudprofilen | Publicerad profil utan Premium: ingår inte i urvalet. | 768 tecken beskrivning, 3 branscher, 1 kunder, 0 kundcase | Nej | Ja | `/partner/cepheo/` |
| Cepheo | F&SCM | Följer huvudprofilen | Publicerad profil utan Premium: ingår inte i urvalet. | 724 tecken beskrivning, 3 branscher, 6 kunder, 1 kundcase | Nej | Ja | `/partner/cepheo/` |
| Cepheo | CRM | Följer huvudprofilen | Publicerad profil utan Premium: ingår inte i urvalet. | 847 tecken beskrivning, 3 branscher, 5 kunder, 2 kundcase | Nej | Ja | `/partner/cepheo/` |
| Columbus Sweden AB | Business Central | Följer huvudprofilen | Kort beskrivning (96 tecken) och inga kunder för området: följer huvudprofilen tills innehållet kompletterats. | 96 tecken beskrivning, 3 branscher, 0 kunder, 0 kundcase | Nej | Ja | `/partner/columbus/` |
| Columbus Sweden AB | F&SCM | **Egen sida** | Partnern har 3 produktområden och området har eget innehåll (kunder och kundcase). | 101 tecken beskrivning, 3 branscher, 6 kunder, 6 kundcase | Ja | Ja | `/partner/columbus/finance-supply-chain/` |
| Columbus Sweden AB | CRM | Följer huvudprofilen | Kort beskrivning (110 tecken) och inga kunder för området: följer huvudprofilen tills innehållet kompletterats. | 110 tecken beskrivning, 3 branscher, 0 kunder, 0 kundcase | Nej | Ja | `/partner/columbus/` |
| CRMK (CRM-Konsulterna) | CRM | Följer huvudprofilen | Ett enda produktområde: innehållet är detsamma som huvudprofilens, en egen sida vore en dubblett. | 246 tecken beskrivning, 4 branscher, 6 kunder, 4 kundcase | Nej | Ja | `/partner/crm-konsulterna/` |
| Dizparc Everest AB | Business Central | Följer huvudprofilen | Ett enda produktområde: innehållet är detsamma som huvudprofilens, en egen sida vore en dubblett. | 284 tecken beskrivning, 3 branscher, 8 kunder, 3 kundcase | Nej | Ja | `/partner/dizparc/` |
| Fellowmind | Business Central | **Egen sida** | Partnern har 3 produktområden och området har eget innehåll (kunder och kundcase). | 849 tecken beskrivning, 3 branscher, 8 kunder, 1 kundcase | Ja | Ja | `/partner/fellowmind/business-central/` |
| Fellowmind | F&SCM | **Egen sida** | Partnern har 3 produktområden och området har eget innehåll (kunder och kundcase). | 735 tecken beskrivning, 3 branscher, 3 kunder, 3 kundcase | Ja | Ja | `/partner/fellowmind/finance-supply-chain/` |
| Fellowmind | CRM | **Egen sida** | Partnern har 3 produktområden och området har eget innehåll (kunder och kundcase). | 204 tecken beskrivning, 3 branscher, 3 kunder, 3 kundcase | Ja | Ja | `/partner/fellowmind/crm/` |
| Implema AB | F&SCM | Följer huvudprofilen | Ett enda produktområde: innehållet är detsamma som huvudprofilens, en egen sida vore en dubblett. | 583 tecken beskrivning, 3 branscher, 2 kunder, 4 kundcase | Nej | Ja | `/partner/implema/` |
| InBiz | Business Central | Följer huvudprofilen | Ett enda produktområde: innehållet är detsamma som huvudprofilens, en egen sida vore en dubblett. | 591 tecken beskrivning, 3 branscher, 0 kunder, 0 kundcase | Nej | Ja | `/partner/inbiz/` |
| Modia | Business Central | Följer huvudprofilen | Ett enda produktområde: innehållet är detsamma som huvudprofilens, en egen sida vore en dubblett. | 578 tecken beskrivning, 3 branscher, 1 kunder, 1 kundcase | Nej | Ja | `/partner/modia/` |
| NAB Solutions | Business Central | **Egen sida** | Partnern har 2 produktområden och området har eget innehåll (egen beskrivning). | 290 tecken beskrivning, 3 branscher, 0 kunder, 0 kundcase | Ja | Ja | `/partner/nab-solutions/business-central/` |
| NAB Solutions | CRM | **Egen sida** | Partnern har 2 produktområden och området har eget innehåll (egen beskrivning). | 302 tecken beskrivning, 2 branscher, 0 kunder, 2 kundcase | Ja | Ja | `/partner/nab-solutions/crm/` |
| Nexer | Business Central | **Egen sida** | Partnern har 2 produktområden och området har eget innehåll (egen beskrivning). | 840 tecken beskrivning, 3 branscher, 0 kunder, 1 kundcase | Ja | Ja | `/partner/nexer/business-central/` |
| Nexer | CRM | **Egen sida** | Partnern har 2 produktområden och området har eget innehåll (kunder och kundcase). | 986 tecken beskrivning, 3 branscher, 5 kunder, 1 kundcase | Ja | Ja | `/partner/nexer/crm/` |
| Norra Commerce Partner | Business Central | Följer huvudprofilen | Ett enda produktområde: innehållet är detsamma som huvudprofilens, en egen sida vore en dubblett. | 250 tecken beskrivning, 3 branscher, 0 kunder, 0 kundcase | Nej | Ja | `/partner/norra-commerce-partner/` |
| Point Taken | CRM | Följer huvudprofilen | Ett enda produktområde: innehållet är detsamma som huvudprofilens, en egen sida vore en dubblett. | 0 tecken beskrivning, 1 branscher, 0 kunder, 0 kundcase | Nej | Ja | `/partner/point-taken/` |
| Sirocco Group | CRM | Följer huvudprofilen | Ett enda produktområde: innehållet är detsamma som huvudprofilens, en egen sida vore en dubblett. | 611 tecken beskrivning, 2 branscher, 0 kunder, 0 kundcase | Nej | Ja | `/partner/sirocco-group/` |
| Texus | F&SCM | Följer huvudprofilen | Publicerad profil utan Premium: ingår inte i urvalet. | 0 tecken beskrivning, 1 branscher, 0 kunder, 0 kundcase | Nej | Ja | `/partner/texus/` |
| United Hours | F&SCM | Följer huvudprofilen | Publicerad profil utan Premium: ingår inte i urvalet. | 0 tecken beskrivning, 1 branscher, 0 kunder, 0 kundcase | Nej | Ja | `/partner/united-hours/` |
| Update Affärssystem AB | Business Central | Följer huvudprofilen | Ett enda produktområde: innehållet är detsamma som huvudprofilens, en egen sida vore en dubblett. | 267 tecken beskrivning, 1 branscher, 0 kunder, 0 kundcase | Nej | Ja | `/partner/update-affarssystem/` |
| Vivicta | Business Central | **Egen sida** | Partnern har 3 produktområden och området har eget innehåll (kunder och kundcase). | 521 tecken beskrivning, 3 branscher, 2 kunder, 1 kundcase | Ja | Ja | `/partner/vivicta/business-central/` |
| Vivicta | F&SCM | **Egen sida** | Partnern har 3 produktområden och området har eget innehåll (kunder och kundcase). | 710 tecken beskrivning, 3 branscher, 8 kunder, 3 kundcase | Ja | Ja | `/partner/vivicta/finance-supply-chain/` |
| Vivicta | CRM | **Egen sida** | Partnern har 3 produktområden och området har eget innehåll (kunder och kundcase). | 803 tecken beskrivning, 4 branscher, 10 kunder, 3 kundcase | Ja | Ja | `/partner/vivicta/crm/` |

Alla 32 adresser är förrenderade med partnerns innehåll, ingen svarar längre med startsidan. Strukturerad data på samtliga: WebPage, Organization (en gång) och BreadcrumbList; 4PS och Update har dessutom FAQPage.

### De 11 egna sidorna

| URL | SEO-titel | Metabeskrivning | H1 | Strukturerad data |
|---|---|---|---|---|
| `/partner/columbus/finance-supply-chain/` | Columbus Sweden: Dynamics 365 F&SCM-partner \| d365.se | Columbus Sweden som Dynamics 365 F&SCM-partner med fokus på Tillverkningsindustri. Se kunder, leveransmodell och kontaktväg. (124 tecken) | Columbus Sweden Dynamics 365 F&SCM-partner | WebPage, Organization, BreadcrumbList |
| `/partner/fellowmind/business-central/` | Fellowmind: Business Central-partner \| d365.se | Fellowmind som Business Central-partner med fokus på Grossist & Distribution och Konsulttjänster. Se kunder, leveransmodell och kontaktväg. (139 tecken) | Fellowmind Business Central-partner | WebPage, Organization, BreadcrumbList |
| `/partner/fellowmind/finance-supply-chain/` | Fellowmind: Dynamics 365 F&SCM-partner \| d365.se | Fellowmind som Dynamics 365 F&SCM-partner med fokus på Tillverkningsindustri och Grossist & Distribution. Se kunder, leveransmodell och kontaktväg. (147 tecken) | Fellowmind Dynamics 365 F&SCM-partner | WebPage, Organization, BreadcrumbList |
| `/partner/fellowmind/crm/` | Fellowmind: Dynamics 365 CRM-partner \| d365.se | Fellowmind som Dynamics 365 CRM-partner med fokus på Konsulttjänster och Tillverkningsindustri. Se kunder, leveransmodell och kontaktväg. (137 tecken) | Fellowmind Dynamics 365 CRM-partner | WebPage, Organization, BreadcrumbList |
| `/partner/nab-solutions/business-central/` | NAB Solutions: Business Central-partner \| d365.se | NAB Solutions som Business Central-partner med fokus på Grossist & Distribution och Finans & Försäkring. Se leveransmodell, målgrupp och kontaktväg. (148 tecken) | NAB Solutions Business Central-partner | WebPage, Organization, BreadcrumbList |
| `/partner/nab-solutions/crm/` | NAB Solutions: Dynamics 365 CRM-partner \| d365.se | NAB Solutions som Dynamics 365 CRM-partner med fokus på Grossist & Distribution och Konsulttjänster. Se leveransmodell, målgrupp och kontaktväg. (144 tecken) | NAB Solutions Dynamics 365 CRM-partner | WebPage, Organization, BreadcrumbList |
| `/partner/nexer/business-central/` | Nexer: Business Central-partner \| d365.se | Nexer som Business Central-partner med fokus på Tillverkningsindustri och Grossist & Distribution. Se leveransmodell, målgrupp och kontaktväg. (142 tecken) | Nexer Business Central-partner | WebPage, Organization, BreadcrumbList |
| `/partner/nexer/crm/` | Nexer: Dynamics 365 CRM-partner \| d365.se | Nexer som Dynamics 365 CRM-partner med fokus på Grossist & Distribution och Tillverkningsindustri. Se kunder, leveransmodell och kontaktväg. (140 tecken) | Nexer Dynamics 365 CRM-partner | WebPage, Organization, BreadcrumbList |
| `/partner/vivicta/business-central/` | Vivicta: Business Central-partner \| d365.se | Vivicta som Business Central-partner med fokus på Transport & Logistik och Telekom & IT-tjänster. Se kunder, leveransmodell och kontaktväg. (139 tecken) | Vivicta Business Central-partner | WebPage, Organization, BreadcrumbList |
| `/partner/vivicta/finance-supply-chain/` | Vivicta: Dynamics 365 F&SCM-partner \| d365.se | Vivicta som Dynamics 365 F&SCM-partner med fokus på Tillverkningsindustri och Jordbruk & Skogsbruk. Se kunder, leveransmodell och kontaktväg. (141 tecken) | Vivicta Dynamics 365 F&SCM-partner | WebPage, Organization, BreadcrumbList |
| `/partner/vivicta/crm/` | Vivicta: Dynamics 365 CRM-partner \| d365.se | Vivicta som Dynamics 365 CRM-partner med fokus på Tillverkningsindustri och Transport & Logistik. Se kunder, leveransmodell och kontaktväg. (139 tecken) | Vivicta Dynamics 365 CRM-partner | WebPage, Organization, BreadcrumbList |

Titel och beskrivning byggs ur partnerns namn, produktområde och produktområdets registrerade branscher, så många som ryms inom 155 tecken. "Se kunder" skrivs bara när området har registrerade kunder. Fullständig tabell: `produktadresser-seo.csv`.

Avvikelse från det tidigare godkända förslaget: Columbus titel är nu "Columbus Sweden: Dynamics 365 F&SCM-partner", eftersom namnet hämtas ur registret.

## 7. Blockerande fel

Inga. Båda besluten från kontrollen är fattade. Kvar att göra utanför sajten: be Texus och United Hours bekräfta sina uppgifter via profileringslänken.

Kontakttestet med en extern partner är fortfarande pausat.
