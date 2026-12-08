# Min D365-plan 2027, Etapp 3: teknisk grund och första användbara version

Datum: 2026-12-08. Status: villkorat slutgodkänd av Thomas 2026-12-08, slutkontrollerad (avsnitt 12) och publicerad samma dag.

## 1. Rättelse av Etapp 1-rapporten
Etapp 1 beskrev att CRM-sidor och produktsidor skrev över "vald produkt" vid vanlig sidvisning. Kodgranskningen i Etapp 3 visade att överskrivningen i stället kom från sju andra ställen (se avsnitt 3). Vanliga produktsidor skrev aldrig till planen.

## 2. Informationsmodell (src/lib/plan2027)
| Område | Var | Innehåll |
| --- | --- | --- |
| Verksamhetsprofil | buyerProfile (oförändrad) | Bransch, storlek och svaren i frågebatteriet |
| Nuvarande systemmiljö | profilens svar om affärssystem och CRM, kompletterade i plan2027 `systems` | Flera system. Nöjdhet med systemet, avsikt, befintlig partner och nöjdhet med partnern är skilda, frivilliga fält |
| Sparade alternativ | plan2027 `items` | Microsoft-produkter, tilläggsprodukter och partners med samma relationsmodell, med eller utan initiativ |
| Utvecklingsinitiativ | plan2027 `initiatives` | Namn, typ (frivillig), läge enligt Generalplanen (frivilligt), parallella aktiviteter |
| Beslutsunderlag | plan2027 `artifacts` | Kalkyler med eget id per version, kopplingsbara till flera initiativ |
| Tillfällig besökskontext | sessionStorage (`setVisitContext`), adressparametrar | Sparas aldrig i planen |
| Buyer Intelligence | orört | Ingen ny mätning, ingen CRM-koppling |

Produktrelationer: sparat alternativ, används idag, utvärderas, beslutad, ska vidareutvecklas, ska ersättas. Partnerrelationer: sparad kandidat, befintlig, utvärderas, vald, övervägs för byte, kompletterande specialist. Initiativlägen: Explore, Frame, Decide, Act, Evolve med kundnära formuleringar; de sju stadierna i besöksanalysen är orörda.

Katalogernas egna id:n används (produktnyckel, ISV-produktens id, partnerns slug). Inget nytt produktregister.

## 3. Ändrade skrivfunktioner (delsteg A)
| Ställe | Tidigare | Nu |
| --- | --- | --- |
| /underlag/?area= (länk från bransch- och produktsidor) | Bytte planens sparade område | Styr bara visningen; sparas först om besökaren väljer det |
| ContextualCta, klick | Sparade område | Sparar inget |
| Partnerlistan i underlagsläge | Filter skrev över bransch, storlek och omfattning, och tömde dem när filtret togs bort | Filter gäller bara vyn |
| Länk från businesscentral.se | Sparade produkt och storlek | Gäller bara besöket |
| Behovsguidens resultat | Sparade guidens produktförslag som vald produkt | Sparar bara besökarens eget branschsvar |
| Kravspecifikationerna | Bytte ut sparad bransch | Fyller bara i en tom profil |
| Äldre snabbguiden | Skrev bransch, storlek, område och produkt | Fyller bara luckor, sparar inget produktförslag |

Bransch och storlek i översikten sparas nu i profilen (en källa) och speglas till sammanhanget. "Vald produkt" heter "Produkt i fokus".

## 4. Migrering
- Körs vid första laddning och efter kontohämtning. Versionerad nyckel `d365_plan_2027_v1`.
- Kortlistan (`d365-shortlist`) blir sparade partnerkandidater, sparade kalkyler i `d365_plan_v1` blir underlag, tidigare "vald produkt" blir ett sparat alternativ. Allt märks som tidigare sparat och visas under "Tidigare sparat i Min plan".
- Inga initiativ, inget nuläge och inga beslut skapas. Behovsguidens resultat ligger kvar som förslag. Uttryckliga svar om nuvarande affärssystem och CRM visas som nuläge.
- Varje äldre uppgift förs över en gång. Det som tagits bort eller rensats förs inte över igen.
- Äldre nycklar lämnas orörda, utom kortlistan som speglas (högst tre partners) så att äldre versioner ser samma kortlista.
- Granskade persistenta nycklar: `d365_buyer_context_v1`, `d365_buyer_profile_v1`, `d365_plan_v1`, `d365-shortlist`, `d365-kalkylator-utkast-v1`, `d365_systemval_context_v1`, guidernas och matchningstesternas egna svarsnycklar samt `buyer_saved_state`. De fyra första slås ihop per fält, övriga behålls som de är och rensas vid full rensning.

## 5. Kontosynkning
- Ny kolumn `buyer_saved_state.plan_v2`. Äldre versioner skriver bara `data` och kan inte skriva över den nya planen.
- Oberoende poster från två enheter behålls, samma post sparas en gång (stabila id:n).
- Borttaget märks och återuppstår inte. Full rensning sparar en tidpunkt och gäller alla enheter och äldre kopior.
- Varje ändring av bransch, storlek, område med mera får en tid. Senaste ändring gäller, även en borttagning. Skiljer sig två ifyllda värden visas det andra som en avvikelse i Min plan i stället för att försvinna. Ingen 24-timmarsregel.
- Före varje sparning till kontot läses kontots plan och slås ihop.

## 6. Sparfunktion och gränssnitt
- Spara i Min plan på tio produktsidor, på tilläggsprodukternas kort och produktsidor, samt befintliga partnerknappar. Ett klick, ingen mätning, inget konto.
- Kortlistan rymmer tre partners för jämförelse och förfrågan. Fler kan sparas; besökaren väljer vilka tre i Min plan.
- /underlag/ har en ny del: tidigare sparat, nuvarande systemmiljö, initiativ (skapa, namnge, typ, läge, aktiviteter, radera), sparade alternativ och sparade underlag.
- Rådgivning från ett initiativ förväljer bara det initiativet; övriga initiativ följer med först om besökaren kryssar i dem.
- "Rensa planen" rensar nu allt, även på kontot.

## 7. Tester
Genomförda i webbläsaren mot den byggda sidan (förhandsvisningen), utan mätning:
A, B, E, I (sju sidvisningar, länkar och filter ändrade inget sparat), C, D, F, G, H, O, X (spara, initiativ, koppla, flera relationer), L (fyra partners, tre i kortlistan), P (två kalkyler), W (rådgivning per initiativ), N och U (äldre uppgifter, tre laddningar, dator och mobil), S, M och T lokalt (borttagning, full rensning, äldre kopia), samt kortlista, partnerjämförelse, partnerförfrågan, startsida, behovsguide, konto och mobilbredd.

Genomförda som automatiska tester av den riktiga sammanslagningskoden (26 tester), inte med två inloggade enheter:
J, Q, R, S, T mellan enheter och V (äldre version mot ny plan). K testat som regel (ändring i Min plan sparas med tid).

Inte genomfört: inloggning från två verkliga enheter, Safari, fysisk mobil, skärmläsare, PDF-utskrift av den nya delen.

Hela testsviten: 2 464 av 2 466 godkända. De två felen är de sedan tidigare kända (menylänk till /systemkollen/ och en saknad branschbild).

## 8. Integritet, faktisk hantering
- Lokal lagring: planen ligger i webbläsaren. Initiativens namn är fritext som besökaren skriver själv; systemnamn och partner väljs ur listor.
- Kontosynkning: bara för inloggade, egen rad (kontrollerad radregel per användare).
- Mätning: sparknappen och arbetsytan skickar ingen ny mätning. Befintliga händelser för kortlistan är oförändrade.
- Formulär och CRM-export: oförändrade. Planens delar följer med bara om besökaren skickar ett formulär och låter delen vara ikryssad.
- Ingen juridisk bedömning är gjord. Lösningen ska inte beskrivas som anonym.

## 9. Kvarvarande begränsningar
- Profilens frågebatteri rymmer fortfarande ett affärssystem och ett CRM; ytterligare system läggs till i arbetsytan.
- Partnerrelation till en viss produkt finns i modellen men har inget gränssnitt.
- Behovsguidens resultat och kravspecifikationer sparas ännu inte som versionerade underlag.
- Avvikelser visas och kan döljas, men det andra värdet får väljas om för hand.
- En äldre version som efter en rensning lägger tillbaka uppgifter utan tid ignoreras av nya versioner.
- Efter kontohämtning laddas sidan om en gång, som tidigare.

## 10. Publicering och återgång
En publicering omfattar: skyddet mot överskrivning, den nya planen och migreringen, den ändrade kontosynkningen, sparknapparna och den nya delen på /underlag/. Kolumnen `plan_v2` finns redan i databasen och är tom och oanvänd av den publicerade versionen.
Återgång: återställ koden. Äldre nycklar är orörda, kortlistan är speglad, och det som sparats i den nya planen ligger kvar i webbläsaren och på kontot och syns igen när den nya versionen publiceras på nytt.
Partner Design System ingår inte och är fortsatt opublicerat.

## 11. Förslag till Etapp 4
Ny sammanhängande utformning av Min plan, versionerade underlag från Behovsguiden och kravspecifikationerna, nästa steg per initiativ, partner kopplad till produkt, val mellan värden vid avvikelse.


## 12. Slutkontroll före publicering (2026-12-08)
Avgränsade kontroller enligt Thomas villkorade slutgodkännande. Fyra fel hittades och rättades innan publicering.

### Rättat
1. Kontobyte i samma webbläsare. Tidigare låg ett kontos plan kvar i webbläsaren efter utloggning och slogs ihop med nästa kontos plan vid inloggning. Nu hör webbläsarens kopia till ett konto: den tas bort vid utloggning och när ett annat konto loggar in, utan att kontots egen plan påverkas. En anonym plan följer med in i det konto besökaren loggar in på.
2. Rensa planen. Tidigare låg märken kvar som namngav tidigare sparade partners och kalkyler, samt guidesvar från Behovsguiden och F&SCM-testet. Nu återstår bara tidpunkten för rensningen, lokalt och på kontot.
3. Förslag sparades som svar. Tre tester lade in sina föreslagna områden som besökarens svar på "Vilka områden vill ni utvärdera?", och den äldre snabbguiden sparade bransch och storlek som kom med en länk. Nu sparas förslag bland bedömningarna och används bara för visning och förifyllnad.
4. Synkning. En sparning som gjordes medan en synkning pågick nådde inte kontot förrän nästa ändring. En enhet med äldre uppgifter kunde skriva över en annan enhets nyare bransch eller storlek. Ett vanligt namnbyte visades som "uppgifter som skilde sig mellan era enheter". Nu slås allt ihop före varje sparning, och en avvikelse visas bara när båda enheterna ändrat samma uppgift sedan senaste synkning.
5. Utskrift. Valen i översikten, vad som gäller för varje alternativ, nöjdhet och avsikt samt kalkylernas siffror saknades i utskriften, och avsnitten gav halvtomma sidor. Nu skrivs uppgifterna ut som text och exemplet ryms på fem sidor.

### Godkända tester i webbläsaren (två testkonton, borttagna efteråt, ingen mätning)
- Samma konto i två webbläsarkontexter: kontots plan på ny enhet, olika produkter från två enheter, parallella initiativ, samtidig ändring av initiativnamn och av bransch (senaste gäller, det andra värdet visas), radering av produkt och initiativ som inte återuppstår.
- En äldre version som sparar till kontot lämnar den nya planen orörd (återgång förlorar inget som skapats i den nya versionen).
- Rensa planen: webbläsare och konto innehåller därefter bara rensningstiden; en enhet med kvarvarande kopia och en äldre versions data återställer inget.
- Kontobyte: efter utloggning finns inget av planen kvar; nästa konto ser inget och får inget sparat; direkt kontobyte utan utloggning; återinloggning ger tillbaka den egna planen; anonym plan följer med in i kontot.
- PDF-exempel via utskrift med två initiativ, sex produkter och partners, tre kalkyler varav två för samma produkt: fem sidor, granskade sida för sida.

### Automatiska tester
32 tester för planen (sex nya för kontobyte, rensning, förslag och avvikelser). Hela sviten: 2 470 av 2 472, samma två kända fel som tidigare.

### Kvar att göra för hand
Safari på Mac och iPhone, skärmläsare (VoiceOver, NVDA), utskrift från Safari och Firefox, två fysiska enheter med ett verkligt konto.

### Kända begränsningar
- En annan enhets ändring syns när sidan laddas om eller när enheten själv sparar något, inte i realtid.
- Uppgifter som tidigare tester redan lagt in som valda områden går inte att skilja från egna svar och ligger kvar tills besökaren ändrar dem.
- En anonym plan i en delad webbläsare följer med in i det konto som loggar in; den går inte att skilja från personens egen.
- Besöksmätningens egna nycklar (besöks-id, sedda partnerprofiler) hör till webbläsaren och tas inte bort vid kontobyte.
- Utloggning tar bort planen ur webbläsaren. Ändringar från de sista sekunderna före en avbruten session kan saknas på kontot.
