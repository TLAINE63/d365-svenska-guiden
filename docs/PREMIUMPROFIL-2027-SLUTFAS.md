# Premiumprofil 2027: slutfas och kvalitetssäkring

Datum: 2026-12-07. Underlag till Thomas instruktion "Slutfas och kvalitetssäkring". De sju publicerade Premiumprofilerna ligger kvar. Ingen ny designrunda är öppnad.

## A. Redaktionella frågor (genomfört)

Thomas slutliga frågor för B3 Elevate, adbriq, Columbus och Vivicta är inlagda och visas under "d365.se:s frågor att ställa inför beslutet", märkta som d365.se:s redaktionella beslutsstöd. Kontrollerat i webbläsare på de fyra profilerna. Ändringen når d365.se vid nästa publicering.

## B. Resterande 13 Premiumprofiler (väntar på godkännande)

Inget är publicerat. Fullständiga uppgifter per partner (huvudbudskap, ingress, särskiljande egenskaper, produktområden, fokusbranscher per produktområde, frågor, kontaktpersoner, datagap) står i `premiumprofil-2027-inventering-13.md`. Skärmbilder av varje inledning ligger i mappen `slutfas` som `inledning-<partner>.png`. Förhandsvisning: `/forhandsvisning/premiumprofil/<partner>/`.

Källor för alla 13: partnerns registrerade uppgifter hos d365.se. Texus och United Hours bygger dessutom på deras egna webbplatser, lästa 2026-12-07 (se nedan). Färgerna är avlästa från partnerns webbplats och inte bekräftade. Bilderna är illustrationer.

### Grupp 1: uppfyller lägsta nivån, få luckor

| Partner | Skärmbild | Luckor att känna till |
|---|---|---|
| CRMK | inledning-crm-konsulterna.png | Särskiljande punkter är d365.se:s sammanställning |
| Dizparc | inledning-dizparc.png | Leveransgeografi och d365.se:s bedömning saknas |
| Implema | inledning-implema.png | Inga namngivna kunder för F&SCM, inget kontaktfoto |
| Norra Commerce Partner | inledning-norra-commerce-partner.png | Inga namngivna kunder |
| InBiz | inledning-inbiz.png | Inga namngivna kunder, inget kontaktfoto |
| Modia | inledning-modia.png | Inga namngivna kunder (ett länkat kundcase) |

### Grupp 2: uppfyller lägsta nivån, flera luckor

| Partner | Skärmbild | Luckor att känna till |
|---|---|---|
| NAB Solutions | inledning-nab-solutions.png | Inga namngivna kunder, ingen egen kontaktperson per område |
| Nexer | inledning-nexer.png | Få namngivna kunder för Business Central och kundservice |
| Sirocco Group | inledning-sirocco-group.png | Få kunduppgifter, teamstorlek i Sverige saknas |
| Point Taken | inledning-point-taken.png | Produktbeskrivning saknas för CRM, inga kunder |
| Update Affärssystem | inledning-update-affarssystem.png | Inga namngivna kunder, inget kontaktfoto |

### Grupp 3: kompletterade redaktionellt ur publika källor

| Partner | Skärmbild | Status |
|---|---|---|
| Texus | inledning-texus.png | Verksamhetsbeskrivning kompletterad. Produktkompetens F&SCM och bransch Tillverkningsindustri enligt Thomas 2026-12-04. Kontaktväg: registrerad adress på partnerns egen domän. Kunder och kontaktperson saknas. |
| United Hours | inledning-united-hours.png | Verksamhetsbeskrivning kompletterad. Ingen direktkontakt: knappen heter "Kontakt via d365.se". Kunder och kontaktperson saknas. |

**Texus, källor:** texus.se (startsidan) och texus.se/om-oss/. Belagt: konsultbolag inom affärssystemen Infor M3 och Microsoft D365, ingår i Kinra-koncernen, kontor i Malmö, samarbetar med över 30 industrikoncerner, verkar i mer än 10 länder, tillverkning och distribution som gemensamma branscher. Texus arbetar alltså även med Infor M3, vilket nu framgår av profilen.

**United Hours, källor:** unitedhours.se/sv (startsidan). Belagt: lösningar inom Dynamics 365, data och analys, handel och AI, expertområde Retail & Commerce (butik, e-handel, transaktionslösningar), kontor i Stockholm och Kungälv. Webbplatsen nämner även Business Central och CRM, som enligt Thomas beslut inte visas.

**Logotyper:** Texus hade en felaktig logotypadress som gav en trasig bild även på dagens publicerade profil. Med Thomas godkännande 2026-12-07 är logotyperna för Texus, United Hours och Update Affärssystem hämtade från partnernas egna webbplatser och inlagda på profiler och kort. Alla 20 Premiumpartner har nu en logotyp.

**United Hours kontaktväg:** ingen e-postadress är registrerad, så en förfrågan hade tagits emot utan att nå partnern. Nu stoppas förfrågan före formuläret, från alla ingångar (profil, partnerkort, jämförelse, förfrågan till flera), och besökaren hänvisas till rådgivning via d365.se. Spärren gäller redan dagens publicerade profil efter nästa publicering och tas bort genom att ta bort partnern ur en lista när en adress är bekräftad.

## C. Kontaktkedjan (förberett, inget skickat)

Ingen förfrågan har skickats till någon partner.

### Så fungerar kedjan i dag

| Steg | Vad som händer | Var det syns i befintliga data |
|---|---|---|
| 1. Köparen öppnar formuläret | Mätning av påbörjat formulär | Anonyma trattdata (formulär påbörjat, kontaktnivå partner) |
| 2. Köparen skickar | Förfrågan sparas, köparen får mejlet "Bekräfta er förfrågan via d365.se" | Förfrågningslistan, en rad per förfrågan |
| 3. Köparen bekräftar via länk | Länken gäller i 7 dagar och kan användas en gång | Bekräftelseraden får en tidpunkt |
| 4. Leverans till partnern | Mejl till produktområdets kontaktperson, annars partnerns huvudadress, med kopia till Thomas och köparen som svarsadress | Mejlloggen, en rad per partner |
| 5. Återkoppling till köparen | Sidan visar "Förfrågan är skickad" och köparen får ett bekräftelsemejl | Mejlloggen |
| 6. CRM | Signalen skapas av databasen när förfrågan sparas, en per inskick | Demand Engine-exporten |

### Om köparen inte bekräftar eller länken är fel

- Bekräftar köparen inte skickas ingenting till partnern. Förfrågan ligger kvar som obekräftad och länken slutar gälla efter 7 dagar. Ingen påminnelse skickas.
- En felaktig länk ger "Länken är ogiltig." En för gammal länk ger "Länken har gått ut. Skicka förfrågan igen." En länk utan kod ger "Länken saknar kod. Öppna länken från mejlet igen."
- En redan använd länk visar att förfrågan är skickad, utan att skicka en gång till.
- Skydd mot missbruk: högst tre bekräftade förfrågningar per avsändare och dygn, högst tio per partner och dygn.

### Nuläge i data (2026-12-07)

- Bekräftelsesteget har aldrig använts: 0 bekräftelserader finns, varken bekräftade eller obekräftade.
- 2 partnerförfrågningar finns totalt, ingen de senaste 90 dagarna. Båda är äldre än bekräftelsesteget.

### Uppföljning med befintliga data

| Mått | Går att följa i dag | Kommentar |
|---|---|---|
| Påbörjade kontaktförfrågningar | Ja | Anonym trattmätning |
| Inskickade men obekräftade | Ja | Bekräftelserad utan tidpunkt |
| Bekräftade | Ja | Bekräftelserad med tidpunkt |
| Levererade | Delvis | Mejlloggen visar att mejlet lämnats till mejltjänsten, inte att partnern läst det |
| Lett till affärsdialog | Nej | Finns bara om status sätts för hand |

Två luckor hittade: bekräftelsemejlet till köparen loggas inte i mejlloggen, och det finns ingen samlad vy som visar de fem stegen bredvid varandra. Ingen av dem är åtgärdad, eftersom det ligger utanför slutfasens avgränsning. En förfrågan räknas inte som kvalificerad affärsmöjlighet i något av måtten.

### Förslag på kontrollerat test

1. Thomas väljer testpartner (Bisqo eller 4PS) och informerar kontaktpersonen.
2. Thomas ger separat klartecken här i chatten.
3. Förfrågan skickas från profilen med Thomas egen adress, företagsnamn och meddelande märkta TESTÄRENDE.
4. Kontroll efter inskick: rad i förfrågningslistan, bekräftelsemejl mottaget, ingenting till partnern.
5. Kontroll av ogiltig länk och av obekräftat läge innan bekräftelsen görs.
6. Bekräftelse via länken. Kontroll: rätt mottagare hos partnern, kopia till Thomas, köparens bekräftelsemejl, mejllogg, CRM-signal.
7. Testraderna tas bort efteråt, så att de inte ingår i statistik eller export.

### Förslag för framtida testärenden

Enklast och säkrast: en fast regel att förfrågningar från Thomas adress med TESTÄRENDE i företagsnamnet aldrig skickas till partnern utan bara till Thomas, och hålls utanför statistik och CRM-export. Då kan kedjan provas när som helst utan att en partner berörs. Det kräver en liten ändring i mottagningen av förfrågningar och är inte byggt.

## D. Produktspecifika adresser (förslag, inget ändrat)

28 produktadresser finns hos 20 partner. Antalet är högre än i förra rapporten eftersom Texus och United Hours nu har ett produktområde.

**Nuläge, kontrollerat mot d365.se 2026-12-07:** alla 28 adresser svarar utan JavaScript med startsidans innehåll: titel "Dynamics 365 i Sverige | d365.se", canonical `https://d365.se/` och startsidans h1. Ingen finns i sitemap. En besökare med JavaScript ser rätt profil och rätt canonical. Det är detta som ska rättas, oavsett vilka sidor som indexeras.

**Förslag:** 11 adresser blir egna indexerbara sidor, övriga 17 behåller produktkontexten för köparen med huvudprofilen som canonical. Regeln är innehållet, inte ett fast antal: en egen sida föreslås när partnern har flera produktområden och området har egen beskrivning eller minst tre egna kunder och kundcase.

| Partner | Område | Adress | Eget innehåll | Kunder och referenser | Förslag | Canonical |
|---|---|---|---|---|---|---|
| 4PS | Business Central | `/partner/4ps-sweden/business-central/` | Ja (265 tecken beskrivning, 1 branscher, leveransprofil) | 5 kunder, 1 kundcase, egen kontaktperson | Följer huvudprofilen | `/partner/4ps-sweden/` |
| adbriq | Business Central | `/partner/adbriq/business-central/` | Ja (707 tecken beskrivning, 2 branscher, leveransprofil) | 1 kunder, 1 kundcase, egen kontaktperson | Följer huvudprofilen | `/partner/adbriq/` |
| B3 Elevate | CRM | `/partner/b3-elevate/crm/` | Ja (750 tecken beskrivning, 1 branscher, leveransprofil) | 0 kunder, 0 kundcase, ingen egen kontaktperson | Följer huvudprofilen | `/partner/b3-elevate/` |
| Bisqo | Business Central | `/partner/bisqo/business-central/` | Ja (286 tecken beskrivning, 2 branscher, leveransprofil) | 2 kunder, 0 kundcase, ingen egen kontaktperson | Följer huvudprofilen | `/partner/bisqo/` |
| Columbus | Business Central | `/partner/columbus/business-central/` | Kort (96 tecken beskrivning, 3 branscher, leveransprofil) | 0 kunder, 0 kundcase, egen kontaktperson | Följer huvudprofilen tills innehållet kompletterats | `/partner/columbus/` |
| Columbus | F&SCM | `/partner/columbus/finance-supply-chain/` | Kort (101 tecken beskrivning, 3 branscher, leveransprofil) | 6 kunder, 6 kundcase, egen kontaktperson | Egen indexerbar sida | `/partner/columbus/finance-supply-chain/` |
| Columbus | CRM | `/partner/columbus/crm/` | Kort (110 tecken beskrivning, 3 branscher, leveransprofil) | 0 kunder, 0 kundcase, egen kontaktperson | Följer huvudprofilen tills innehållet kompletterats | `/partner/columbus/` |
| CRMK | CRM | `/partner/crm-konsulterna/crm/` | Ja (246 tecken beskrivning, 4 branscher, leveransprofil) | 9 kunder, 4 kundcase, egen kontaktperson | Följer huvudprofilen | `/partner/crm-konsulterna/` |
| Dizparc | Business Central | `/partner/dizparc/business-central/` | Ja (284 tecken beskrivning, 3 branscher, leveransprofil) | 8 kunder, 3 kundcase, egen kontaktperson | Följer huvudprofilen | `/partner/dizparc/` |
| Fellowmind | Business Central | `/partner/fellowmind/business-central/` | Ja (849 tecken beskrivning, 3 branscher, leveransprofil) | 8 kunder, 1 kundcase, egen kontaktperson | Egen indexerbar sida | `/partner/fellowmind/business-central/` |
| Fellowmind | F&SCM | `/partner/fellowmind/finance-supply-chain/` | Ja (735 tecken beskrivning, 3 branscher, leveransprofil) | 3 kunder, 3 kundcase, egen kontaktperson | Egen indexerbar sida | `/partner/fellowmind/finance-supply-chain/` |
| Fellowmind | CRM | `/partner/fellowmind/crm/` | Ja (204 tecken beskrivning, 3 branscher, leveransprofil) | 3 kunder, 3 kundcase, egen kontaktperson | Egen indexerbar sida | `/partner/fellowmind/crm/` |
| Implema | F&SCM | `/partner/implema/finance-supply-chain/` | Ja (583 tecken beskrivning, 3 branscher, leveransprofil) | 2 kunder, 4 kundcase, egen kontaktperson | Följer huvudprofilen | `/partner/implema/` |
| InBiz | Business Central | `/partner/inbiz/business-central/` | Ja (591 tecken beskrivning, 3 branscher, leveransprofil) | 0 kunder, 0 kundcase, ingen egen kontaktperson | Följer huvudprofilen | `/partner/inbiz/` |
| Modia | Business Central | `/partner/modia/business-central/` | Ja (578 tecken beskrivning, 3 branscher, leveransprofil) | 1 kunder, 1 kundcase, egen kontaktperson | Följer huvudprofilen | `/partner/modia/` |
| NAB Solutions | Business Central | `/partner/nab-solutions/business-central/` | Ja (290 tecken beskrivning, 3 branscher, leveransprofil) | 0 kunder, 0 kundcase, ingen egen kontaktperson | Egen indexerbar sida, komplettera referenser | `/partner/nab-solutions/business-central/` |
| NAB Solutions | CRM | `/partner/nab-solutions/crm/` | Ja (302 tecken beskrivning, 2 branscher, leveransprofil) | 0 kunder, 3 kundcase, ingen egen kontaktperson | Egen indexerbar sida | `/partner/nab-solutions/crm/` |
| Nexer | Business Central | `/partner/nexer/business-central/` | Ja (840 tecken beskrivning, 3 branscher, leveransprofil) | 0 kunder, 1 kundcase, egen kontaktperson | Egen indexerbar sida | `/partner/nexer/business-central/` |
| Nexer | CRM | `/partner/nexer/crm/` | Ja (986 tecken beskrivning, 3 branscher, leveransprofil) | 5 kunder, 1 kundcase, egen kontaktperson | Egen indexerbar sida | `/partner/nexer/crm/` |
| Norra Commerce Partner | Business Central | `/partner/norra-commerce-partner/business-central/` | Ja (250 tecken beskrivning, 3 branscher, leveransprofil) | 0 kunder, 0 kundcase, egen kontaktperson | Följer huvudprofilen | `/partner/norra-commerce-partner/` |
| Point Taken | CRM | `/partner/point-taken/crm/` | Kort (0 tecken beskrivning, 1 branscher, leveransprofil) | 0 kunder, 0 kundcase, egen kontaktperson | Följer huvudprofilen | `/partner/point-taken/` |
| Sirocco | CRM | `/partner/sirocco-group/crm/` | Ja (611 tecken beskrivning, 2 branscher, leveransprofil) | 0 kunder, 0 kundcase, ingen egen kontaktperson | Följer huvudprofilen | `/partner/sirocco-group/` |
| Texus | F&SCM | `/partner/texus/finance-supply-chain/` | Kort (0 tecken beskrivning, 1 branscher, leveransprofil) | 0 kunder, 0 kundcase, ingen egen kontaktperson | Följer huvudprofilen | `/partner/texus/` |
| United Hours | F&SCM | `/partner/united-hours/finance-supply-chain/` | Kort (0 tecken beskrivning, 1 branscher, leveransprofil) | 0 kunder, 0 kundcase, ingen egen kontaktperson | Följer huvudprofilen | `/partner/united-hours/` |
| Update | Business Central | `/partner/update-affarssystem/business-central/` | Ja (267 tecken beskrivning, 1 branscher, leveransprofil) | 0 kunder, 0 kundcase, ingen egen kontaktperson | Följer huvudprofilen | `/partner/update-affarssystem/` |
| Vivicta | Business Central | `/partner/vivicta/business-central/` | Ja (521 tecken beskrivning, 3 branscher, leveransprofil) | 2 kunder, 1 kundcase, egen kontaktperson | Egen indexerbar sida | `/partner/vivicta/business-central/` |
| Vivicta | F&SCM | `/partner/vivicta/finance-supply-chain/` | Ja (710 tecken beskrivning, 3 branscher, leveransprofil) | 8 kunder, 3 kundcase, egen kontaktperson | Egen indexerbar sida | `/partner/vivicta/finance-supply-chain/` |
| Vivicta | CRM | `/partner/vivicta/crm/` | Ja (803 tecken beskrivning, 4 branscher, leveransprofil) | 12 kunder, 3 kundcase, egen kontaktperson | Egen indexerbar sida | `/partner/vivicta/crm/` |

### Föreslagna titlar och metabeskrivningar för egna sidor

| Adress | Föreslagen titel | Föreslagen metabeskrivning |
|---|---|---|
| `/partner/columbus/finance-supply-chain/` | Columbus: Dynamics 365 F&SCM-partner | d365.se | Columbus som Dynamics 365 F&SCM-partner med fokus på Tillverkningsindustri. Se kunder, leveransmodell och kontaktväg. |
| `/partner/fellowmind/business-central/` | Fellowmind: Business Central-partner | d365.se | Fellowmind som Business Central-partner med fokus på Grossist & Distribution, Konsulttjänster och Retail & E-handel. Se kunder, leveransmodell och kontaktväg. |
| `/partner/fellowmind/finance-supply-chain/` | Fellowmind: Dynamics 365 F&SCM-partner | d365.se | Fellowmind som Dynamics 365 F&SCM-partner med fokus på Tillverkningsindustri. Se kunder, leveransmodell och kontaktväg. |
| `/partner/fellowmind/crm/` | Fellowmind: Dynamics 365 CRM-partner | d365.se | Fellowmind som Dynamics 365 CRM-partner med fokus på Konsulttjänster. Se kunder, leveransmodell och kontaktväg. |
| `/partner/nab-solutions/business-central/` | NAB Solutions: Business Central-partner | d365.se | NAB Solutions som Business Central-partner med fokus på Grossist & Distribution. Se leveransmodell, målgrupp och kontaktväg. |
| `/partner/nab-solutions/crm/` | NAB Solutions: Dynamics 365 CRM-partner | d365.se | NAB Solutions som Dynamics 365 CRM-partner med fokus på Grossist & Distribution och Konsulttjänster. Se kunder, leveransmodell och kontaktväg. |
| `/partner/nexer/business-central/` | Nexer: Business Central-partner | d365.se | Nexer som Business Central-partner med fokus på Tillverkningsindustri, Grossist & Distribution och Retail & E-handel. Se kunder, leveransmodell och kontaktväg. |
| `/partner/nexer/crm/` | Nexer: Dynamics 365 CRM-partner | d365.se | Nexer som Dynamics 365 CRM-partner med fokus på Grossist & Distribution, Tillverkningsindustri och Retail & E-handel. Se kunder, leveransmodell och kontaktväg. |
| `/partner/vivicta/business-central/` | Vivicta: Business Central-partner | d365.se | Vivicta som Business Central-partner med fokus på Transport & Logistik. Se kunder, leveransmodell och kontaktväg. |
| `/partner/vivicta/finance-supply-chain/` | Vivicta: Dynamics 365 F&SCM-partner | d365.se | Vivicta som Dynamics 365 F&SCM-partner med fokus på Tillverkningsindustri. Se kunder, leveransmodell och kontaktväg. |
| `/partner/vivicta/crm/` | Vivicta: Dynamics 365 CRM-partner | d365.se | Vivicta som Dynamics 365 CRM-partner med fokus på Tillverkningsindustri, Transport & Logistik och Offentlig sektor. Se kunder, leveransmodell och kontaktväg. |

För adresser som följer huvudprofilen används huvudprofilens titel och beskrivning, och canonical pekar på huvudprofilen. Titlar och beskrivningar för samtliga 28 adresser står i `produktadresser-seo.csv`.

### Det här ingår när tabellen är godkänd

- Egna sidor: förrenderad HTML, unik titel och metabeskrivning, h1 med partner och produktområde, produktområdets innehåll, egen canonical, plats i sitemap, länk från huvudprofilen och från produktområdets partnerlista.
- Övriga adresser: förrenderad HTML med huvudprofilens innehåll och canonical till huvudprofilen, utanför sitemap.
- Ingen produktadress ska längre svara med startsidans innehåll.

### Duplicerad organisationsdata

Huvudprofilen (kontrollerat på Fellowmind) har Organization två gånger i den förrenderade sidan: en med partnerns webbplats och en utan. Den ena kommer från förrenderingen och den andra från sidan själv. Förslag: behåll en, med partnerns webbplats, och ta bort den andra i samma ändring som produktadresserna. Inget är ändrat.

## E. Databas

Ingen uppgradering. Mätvärdena från etapp 2 gäller. Inga prestandaproblem har uppstått under arbetet.

## F. Avgränsning som följts

Grundprofiler, matchning, relevansordning, stadieklassificering, partneravtal och externa datavyer är orörda. Ändringar i databasen: endast logotypadressen för Texus, United Hours och Update Affärssystem.

## Status

| Del | Status |
|---|---|
| 7 publicerade Premiumprofiler | Kvar, frågor godkända för alla sju |
| 13 i förhandsvisning | Väntar på Thomas granskning och godkännande, i omgångar |
| Texus och United Hours | Kompletterade, obekräftade av partnern |
| Kontaktkedjan | Kartlagd, test förberett, väntar på klartecken |
| Produktadresser | Tabell framtagen, väntar på godkännande |
| Databas | Ingen åtgärd |

## Beslut och genomförande 2026-12-07 (kväll)

Thomas godkände publicering av alla 13 återstående Premiumprofiler och SEO-tabellen. Kontakttestet väntar: ingen partner är informerad.

- Alla 20 Premiumprofiler visar Premiumprofil 2027. De 13 nya visar bara de allmänna frågorna tills deras egna frågor är godkända.
- 11 produktadresser är egna sökbara sidor (src/data/partnerProductPages.json) med egen titel, beskrivning, canonical, rubrik med produktområde och plats i sajtkartan. Övriga produktadresser förrenderas med huvudprofilens uppgifter och canonical till huvudprofilen.
- Produktflikarna på profilen är riktiga länkar till produktadresserna.
- Varje profilsida har en organisationsuppmärkning i stället för två.
- Ändringarna gäller på d365.se efter nästa publicering.

