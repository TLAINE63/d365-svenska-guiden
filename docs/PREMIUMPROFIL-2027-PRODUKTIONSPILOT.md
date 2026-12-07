# Premiumprofil 2027: produktionspilot

Datum: 2026-12-07. Status: piloten godkänd av Thomas och aktiverad 2026-12-07 för Fellowmind, 4PS och Bisqo. Publiceringsdatum: 2026-12-07.

## 1. Slutliga korrigeringar (presentationslagret, inga partneruppgifter ändrade)

| Partner | Åtgärd |
|---|---|
| B3 Elevate | Punkten om kontor på flera orter visas inte när bara en kontorsort är registrerad. Gäller även dagens publicerade profil. |
| adbriq | Kunderna visas en per kort i stället för på en rad, med lägre kort för referenser utan egen sida. Kunduppgifterna är oförändrade. |
| Columbus | AI-avsnittet visas inte när AI-profilen saknar registrerat innehåll. "Microsoft Inner Circle i över 20 år" i inledningen ersatt med "Business Central och F&SCM", som finns i partnerns uppgifter. |
| Vivicta | Branschnamnet på den egna lösningen visas inte när det inte motsvarar en standardbransch. Lösningen visas men kopplas inte till en fokusbransch. |
| Bisqo | Befintlig illustrationsbild behålls. |
| Alla | Partnerns utökade kompetenser visas under "Vad kan partnern hjälpa er med?" i stället för under Aktuellt. Partnerspecifika frågor visas först när Thomas godkänt dem. |

## 2. Produktionsplan

Aktiveringen styrs av en lista i `src/data/premiumProfileRollout.ts`.

1. Thomas godkänner publiceringen och de sex pilotfrågorna.
2. Fellowmind, 4PS och Bisqo läggs i `ACTIVE_PROFILES` (godkända frågor i `APPROVED_QUESTIONS`) och sajten publiceras.
3. Produktionskontrollerna i avsnitt 4 körs på d365.se.
4. Efter godkänd pilot läggs B3 Elevate, adbriq, Columbus och Vivicta till på samma sätt.
5. Övriga 13 Premiumprofiler behåller nuvarande presentation.

Adresser, titlar, beskrivningar, canonical, strukturerad data, sitemap, besöksmätning, kontaktformulär och rådgivning ligger kvar i sidan runt profilen och ändras inte av aktiveringen.

## 3. Återställning

Ta bort partnerns slug ur `ACTIVE_PROFILES` och publicera. Föregående profilversion visas då igen. Inga uppgifter i databasen berörs, så inget behöver återställas där.

## 4. Kontroller

Gjorda före aktivering, med piloten tillfälligt påslagen i utvecklingsmiljön (dator och mobil):

- Publika adresser `/partner/bisqo/`, `/partner/4ps-sweden/`, `/partner/fellowmind/` och produktadressen `/partner/fellowmind/business-central/` öppnas med oförändrad titel och canonical.
- En h1 per sida, ingen sidledsrullning.
- Kontaktformuläret öppnas med rätt partner och produkt. Inget skickades.
- Icke aktiverade profiler (Columbus, B3 Elevate) visar föregående version.
- Automatiskt test: de tre pilotprofilerna går att förrendera, med och utan aktivering.
- All mätning var avstängd i kontrollen, så ingen statistik eller förfrågan skapades.

Kvar att göra på d365.se efter aktivering: förrenderad HTML och metadata, sitemap, laddningstid, bildvikt, Min plan, partnerjämförelse, rätt mottagare i kontaktformulär, rådgivning, besöksmätning och CRM-signaler.

## 5. Nuläge, 28 dagar till och med 2026-12-07

| Mätpunkt | Fellowmind | 4PS | Bisqo | Alla Premiumprofiler |
|---|---:|---:|---:|---:|
| Profilvisningar (sajtens besöksdata, utan robotar) | 13 | 10 | 8 | 136 |
| Besök med profilvisning | 12 | 7 | 8 | 121 |
| Genomsnittlig aktiv tid per visning | 30 s | 70 s | 27 s | 26 s |
| Visningar med minst 10 s aktiv tid | 9 | 5 | 7 | 65 |
| Klick på kundcase | 11 | 0 | 0 | 13 |
| Öppnat kontaktformulär från profil | 0 | 0 | 0 | 0 |
| Inskickade partnerförfrågningar | 0 | 0 | 0 | 0 |

Hela sajten samma period: 2 sparade partner, 3 tillagda i jämförelse och 17 jämförelsevisningar, 5 till 6 klick till partners webbplats, 1 rådgivningsärende och 1 genomfört rådgivningsmöte.

Intressesignaler är visningar, tid, kundcaseklick, sparade partner och jämförelser. Faktiska affärsmöjligheter är inskickade förfrågningar och rådgivningsärenden.

Mätpunkter som saknas eller är osäkra:

- Sparade partner och jämförelser lagras utan säker koppling per partner i alla flöden, så de redovisas för hela sajten.
- Tre räknare för profilvisningar ger olika tal (136, cirka 137 och 629). Den högsta räknar även förrenderade och automatiska anrop. Besöksdatan utan robotar används som jämförelsetal.
- Klick på bokningslänken till kalendern har inga registrerade händelser under perioden.
- Aktiv tid finns bara i sajtens besöksdata, inte i partnerstatistiken.
- Talen är små. En jämförelse efter piloten behöver minst 28 dagar och ska läsas som riktning, inte som bevis.

## 6. Godkännande 2026-12-07

Thomas godkände piloten för Fellowmind, 4PS och Bisqo samt de sex redaktionella frågorna i slutlig formulering. Frågorna visas under rubriken "d365.se:s frågor att ställa inför beslutet" med raden att de är redaktionellt beslutsstöd och inte kommer från partnern.

Källtransparens: rubrik, ingress, särskiljande punkter och paketerade erbjudanden märks som sammanställda av d365.se och inte bekräftade av partnern. Verifieringsmärkets förklaring säger att sådana texter inte omfattas av verifieringen. Bilder framtagna av d365.se märks Illustrationsbild.

Tabellen i avsnitt 5 är referensvärdet inför lanseringen. Besöksdatan utan robotar är primärt jämförelsemått. Uppföljningen redovisar både antal och andel per profilvisning, så att ökad trafik inte läses som effekt av designen.

Thomas interna ambitionsmål per månad för första kvartalet 2027 (inga prognoser eller löften till partner): 400 till 500 profilvisningar, 45 till 60 s aktiv tid, 40 till 60 kundcaseklick, 15 till 25 sparade partner, 15 till 25 jämförelser, 10 till 15 öppnade kontaktformulär, 3 till 5 inskickade förfrågningar och 5 till 10 rådgivningsärenden.

Nästa omgång (B3 Elevate, adbriq, Columbus, Vivicta) kräver separat klartecken. CRM-logik och stadieklassificering ändras inte i piloten.

## 7. Produktionskontroller på d365.se 2026-12-07

Körda direkt efter publiceringen, på dator (1280 px) och mobil (390 px). Alla skrivande anrop stoppades i kontrollen och lästes av, så ingen statistik, förfrågan eller CRM-signal skapades.

| Kontroll | Resultat |
|---|---|
| Publika adresser | `/partner/fellowmind/`, `/partner/4ps-sweden/` och `/partner/bisqo/` svarar 200 med ny profil i den förrenderade sidan. |
| Produktadress | `/partner/fellowmind/business-central/` öppnar rätt produkt med egen titel och canonical. Den förrenderade filen för produktadresser är sajtens allmänna startfil, vilket gäller alla partner sedan tidigare och inte ändrats av piloten. |
| Metadata | Titel, beskrivning, canonical och delningsbild oförändrade. Ingen noindex. |
| Strukturerad data | WebPage, Organization och BreadcrumbList på alla tre, FAQPage på 4PS. Fellowmind har Organization två gånger, som före piloten. |
| Sitemap | De tre adresserna finns i `sitemap-partners.xml`. Förhandsvisningen finns inte i någon sitemap. |
| Rubriker och bredd | En h1 per sida, ingen sidledsrullning, inga trasiga bilder eller råa tecken. |
| Laddning | Sidan klar på 1,2 till 1,4 s i kontrollen. Tyngsta bild var Thomas porträtt (490 kB), nu ersatt med en version på 32 kB. Inledningsbilder 110 till 210 kB. |
| Produktkontext | Fellowminds tre produktområden visar egna fokusbranscher, kundstorlekar och uppdrag. |
| Befintligt innehåll | Utökade kompetenser, event, publika källor, INSIDE och d365.se:s frågor finns kvar. |
| Min plan | Spara och ta bort fungerar. Händelsen bär partnerns namn. |
| Jämförelse | `/jamfor-partners/?a=fellowmind&b=bisqo` visar båda. |
| Kontaktformulär | Öppnas med rätt partner och produkt. Inget skickades, eftersom en inskickad förfrågan går till partnern. Mottagarlogiken är inte ändrad. |
| Rådgivning | Formuläret öppnas med partner och produkt som sammanhang. Inget skickades. |
| Besöksmätning | Profilvisning, sidvisning, sparad partner och rådgivningsklick skickas med rätt partner. |
| CRM | Ingen kod för CRM-export, Snitcher eller stadier är ändrad. Ingen provsändning gjord. |
| Övriga profiler | Columbus och B3 Elevate visar föregående profil. BE-terna (Grundprofil) oförändrad. |

Hänföring per partner: sparad partner (`partner_added_to_shortlist`) och rådgivningsklick bär redan partnerns namn och kan därför räknas per partner från och med nu utan kodändring. Tillagd i jämförelse och jämförelsevisning finns som händelser per partner, men provkördes inte i kontrollen. Nuläget före piloten sammanställdes för hela sajten, så jämförelsen per partner för dessa två mått börjar vid publiceringen.
