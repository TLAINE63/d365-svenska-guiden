# Min D365-plan 2027, Etapp 4A: progressiv arbetsyta (förhandsvisning)

Datum: 2026-12-08. Status: klickbar förhandsvisning, inte publicerad som ny Min plan. Ordinarie `/underlag/` är oförändrad.

Adress: `/forhandsvisning/min-d365-plan/` (noindex, ingen mätning, inga formulär, inte i sitemap).

## 1. Vad som levereras

- En arbetsyta, `PlanWorkspace2027`, som visar olika mycket beroende på vad planen innehåller. Det är samma komponenter i alla lägen, inte fyra sidor.
- Sju exempelplaner i fyra situationer, valbara överst i förhandsvisningen:
  - Tom plan: helt tom plan.
  - Nyfiken besökare: en sparad partner, en sparad tilläggsprodukt, tidigare sparat (neutralt överfört).
  - Aktiv utvärderare: Business Central-kund som söker tillägg, nytt CRM vid sidan av affärssystemet.
  - Flera initiativ: affärssystem, budget och AI samtidigt, med två kalkyler för samma produkt.
- Fördjupad initiativvy, presentation av sparade alternativ och beslutsunderlag, föreslagen navigation och ett designexempel för sparåterkoppling och siffra i menyn.

## 2. Komponentstruktur

| Del | Fil | Uppgift |
| --- | --- | --- |
| Arbetsytan | `src/components/plan2027/PlanWorkspace2027.tsx` | Huvud, de fem ingångarna, översikt, verksamhet, initiativ, sparat, underlag |
| Kort för sparat alternativ | `src/components/plan2027/PlanItemCard.tsx` | Återanvänder publicerade kort och lägger planens val under |
| Gränssnitt mot lagringen | `src/components/plan2027/types.ts` | `PlanActions`: allt arbetsytan får göra med planen |
| Nästa steg | `src/lib/plan2027/planNextSteps.ts` | Ren regel, testad |
| Exempelplaner | `src/lib/plan2027/previewScenarios.ts` | Byggs med modellens egna funktioner |
| Förhandsvisningen | `src/pages/MinPlanPreview.tsx` | Exempelväljare, testtillstånd i minnet, spardemo |

Arbetsytan känner inte till lagringen. Förhandsvisningen ger den ett testtillstånd i minnet. I Etapp 4B kan samma arbetsyta få planens ordinarie sparfunktioner utan att byggas om.

## 3. Navigation

Fem ingångar som flikar i arbetsytans huvud: Översikt, Min verksamhet, Initiativ, Sparat, Underlag. Vyn ligger i adressen (`?vy=`, `?initiativ=`), så att webbläsarens bakåtknapp fungerar och en vy går att länka till.

- En flik visas först när den har innehåll. Tom plan har inga flikar och inga räknare. En sparad partner ger två flikar (Översikt, Sparat).
- Räknarna i huvudet visas bara när minst två av dem är större än noll.
- På mobil ligger flikarna på en rad som går att dra i sidled.

Flikar valdes framför en lång sida med sektioner eftersom den strukturerade användaren annars får en mycket lång sida. En sidomeny valdes bort eftersom den tar plats på mobil och ser ut som ett administrationsverktyg.

## 4. Progressiv presentation

| Planens innehåll | Översikten visar |
| --- | --- |
| Inget | Kort förklaring, tre löften (inget konto, ingen kontakt, egen kontroll), Behovsguiden och fyra ingångar |
| Sparade alternativ utan initiativ | Korten direkt och en frivillig fråga om att samla dem kring ett behov |
| Ett eller flera initiativ | Verksamhet och systemmiljö (om angivet), initiativkort, sparat utan initiativ, senaste underlag |
| Tidigare sparat | Neutral ruta överst, utan tolkning |

## 5. Återanvända delar

- `IsvSolutionCard` (compact) för tilläggsprodukter, med produktens befintliga nivå och märkning. Ny frivillig egenskap `saveSlot` gör att kortets egen sparknapp kan döljas inne i planen; alla befintliga placeringar är oförändrade.
- `PartnerCardHeader`, `VerifiedPartnerBadge` och premiumkortens färger (`premium-partner-card`) för publicerade Premiumpartners. Grundprofiler visas som ljust kort med texten "Partner, grundprofil".
- Microsofts produktikoner ur `d365ProductBranding`.
- Etapp 3:s modell (`src/lib/plan2027/model.ts`) oförändrad: relationer, initiativtyper, lägen, systemmiljö, kortlistans gräns på tre, neutral märkning av tidigare sparat.
- Listan över systemnamn från befintlig `PlanWorkspace`.
- Isoleringen för förhandsvisningar (`previewPaths.ts`): noindex, avstängd mätning, stoppade formulär.

Partner Design System används inte. Partnerkorten i förhandsvisningen är de publicerade delarna, inte `PartnerBrandCard`.

## 6. Nästa steg

Högst tre steg per initiativ, valda av initiativets uttryckligt angivna typ och av vad som saknas i initiativet. Stegen pekar bara på befintliga sidor (testet kontrollerar att varje adress finns). Utan angiven typ visas inga steg. Texten säger att det är förslag, inte rekommendationer. Ingen AI och ingen rangordning.

## 7. Isolering, kontrollerat i webbläsaren

- En verklig plan lades i webbläsarens lagring före testet. Den syntes inte i förhandsvisningen och var oförändrad efter alla klick.
- Inga skrivande anrop till Lovable Cloud och inga mätanrop gick ut.
- Sidan har `noindex, nofollow`.
- Rådgivningsknappen visar bara en förklaring. Inget formulär öppnas eller skickas.

Menyn överst är sajtens vanliga meny och visar som vanligt om besökarens egen plan är påbörjad.

## 8. Kontroller

Webbläsartest på dator (1280) och mobil (390): alla sju exempel, skapa initiativ från ett sparat alternativ, koppla alternativ, öppna initiativ, att ett initiativ inte visar ett annats alternativ, alla fem ingångar, spardemon, rensning, inget breddspill. Automatiska tester: fyra nya för nästa steg, förhandsvisningens spärr uppdaterad.

Inte testat: Safari, fysisk mobil, skärmläsare, utskrift av den nya arbetsytan.

## 9. Begränsningar

- Bara kalkyler sparas som underlag i dag. Resultat från Behovsguiden, kravspecifikationer och diagnoser finns i sina verktyg men inte som sparade underlag i planen. Förhandsvisningen visar därför bara kalkyler.
- Initiativ har namn, typ och läge. Ett eget fält för verksamhetsbehov finns inte i modellen och har inte lagts till.
- Bransch och storlek visas som exempeltext. I produktion kommer de ur den befintliga verksamhetsprofilen och frågorna, som inte visas i förhandsvisningen.
- Grundprofiler har inga registrerade uppgifter i byggets partnerdata utöver namn och produkter, så kortet är kort.
- Systemnamn väljs ur en fast lista (ingen fritext), vilket är ett medvetet val från Etapp 3.
- Siffran i menyn och den kvarstående bekräftelsen vid sparknappen är designexempel. Dagens sparknapp visar redan ett meddelande med länken Öppna Min plan.
- Samlad formgiven PDF är inte byggd. Utskriftsknappen använder webbläsarens utskrift som i Etapp 3.

## 10. Rekommenderad avgränsning för Etapp 4B (införande)

1. Låt `/underlag/` rendera `PlanWorkspace2027` med planens ordinarie sparfunktioner och verksamhetsprofilen som källa för bransch och storlek.
2. Lägg det befintliga frågebatteriet under Min verksamhet, hopfällt, i stället för överst på sidan.
3. Koppla rådgivningen till befintlig `PlanContactDialog` med initiativet förvalt.
4. Behåll konfliktmeddelanden mellan enheter och utskriftsstödet från Etapp 3.
5. Besluta separat om siffran i menyn och den kvarstående sparbekräftelsen.
6. Besluta separat om fler underlagstyper (Behovsguiden, kravspecifikation) och om ett fält för verksamhetsbehov. Båda kräver tillägg i modellen.
7. Synkning, migrering, mätning, rangordning och matchning lämnas orörda.

Återgång i 4B: en flagga som låter `/underlag/` visa den tidigare arbetsytan.
