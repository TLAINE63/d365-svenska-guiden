# Min D365-plan 2027, Etapp 3: teknisk grund och första användbara version

Datum: 2026-12-08. Status: byggt och testat i förhandsvisningen. Inget är publicerat.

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
