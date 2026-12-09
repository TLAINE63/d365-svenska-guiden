# Wrapped & Rapporter, 2026-12-09

Redaktion > Statistik & synlighet > Wrapped & Rapporter.

- Partner-Wrapped och Totalrapport visar egna partneraggregat och sajtens totalsiffror. Ekosystem-Wrapped saknar privata partnersiffror.
- ISV-Wrapped visar besöken på sidor om tilläggslösningar (katalogen, guiderna, produkt- och leverantörssidorna), månadstrend och fördelning per system. Med vald leverantör tillkommer besöken på leverantörens egna sidor. Skickas som mejlunderlag, aldrig direkt från Redaktionen.
- Perioder: senaste tre, sex eller tolv månaderna, sedan publicering / första registrerade besöket och egna datum för exempelvis ett avslutat avtal.
- Registrerade avtalskontakter, profilkontakter, aktiva partnerprenumeranter och aktiva rapportmottagare hämtas från befintliga källor. Direktutskick kräver samma partnerkoppling och ny kontroll av avregistrering/spärrning. Mottagarna visas före bekräftelse och delar Till-rad endast inom partnern.
- Externa företag/personer har ett privat adressregister utan publika profiler eller nyhetsbrevsregistrering. Externa rapporter hämtas som EML-mejlunderlag för eget mejlprogram (Thomas val); externa adresser ligger i Bcc för att inte avslöjas för varandra. Ingen automatisk extern kampanj eller kall appmejlning.
- Rapportdata läses vid varje förhandsvisning/utskick. Företagsidentifiering är senaste synkade data, inte realtid. Unika besökare räknas per dag; produktintresse redovisas som sidvisningar, inte köpintention. Alla registrerade besökare räknas, inklusive Thomas och partnerpersonal.
- Befintliga månatliga partnerberäkningar återanvänds och hela datamängden pagineras. Listor/matchningar/jämförelser är separata mätpunkter och summeras inte till en påhittad total räckvidd.
- Direkt rapportutskick kräver admin/editor-session med omedelbar rollkontroll. Exportnyckel ger ingen åtkomst. Utskicks-id tas i anspråk före mejlning för att undvika dubbla utskick.

## Verifierat

- 23 tester passerade (Wrapped-regler och befintliga trafikexporttester).
- Inloggad kontroll: Sirocco Partner-Wrapped och Totalrapport, ekosystem utan privata Siroccosiffror, externa kontaktuppgifter sparade och ändrade via UI, lästes tillbaka och endast den skapade testkontakten raderades.
- EML-mejlunderlaget laddades ned i webbläsaren.
- Mobil rapportbredd 338px, innehållsbredd 338px (ingen horisontell överbredd). Desktopförhandsgranskning kontrollerad.
- Ett tydligt märkt internt Totalrapport-test accepterades av mejltjänsten. Ingen partner har fått ett test eller skarpt utskick.

## Inte verifierat

- Faktisk inkorgsmottagning, Outlook/Gmail-rendering och öppning/redigering av EML i Thomas eget mejlprogram.
- Skarpt partnerutskick kräver separat godkännande. Samma tjänstanrop användes för internt test men externa mottagare har inte kontaktats.
- Redaktionens nya flik måste publiceras för att nå d365.se; rapportfunktion och privat tabell är redan aktiva.

## Teman (2026-12-09)
Temat väljs i Redaktionen per utskick: Standard, Vinter, Vår, Sommar, Höst, Lucia, Jul, Nyår och Avslutning. Temat ändrar färger, rubrikrad och hälsning. Avslutning ger rubriken Slutrapport, perioden sedan publicering och ett tack för samarbetet före signaturen. Siffrorna påverkas aldrig. Temana ligger i `supabase/functions/manage-partner-reports/wrappedThemes.ts`.
Varje tema har en egen textfri bild överst (1280 x 640, pekare i `src/assets/wrapped/`), som mejlet hämtar från d365.se; temats färger syns när bilder blockeras.

## D365 Market Insight (2026-12-09)
Fliken Market Insight under Wrapped & Rapporter bygger marknadsrapporten för hela ekosystemet från aktuella data (åtgärd `wrapped_insight`, endast läsning). En modell (`marketInsightModel.ts`) ger alla diagram, tabeller och insiktsmeningar; `marketInsightReport.ts` ger hela rapporten (webb, A4-utskrift) och det korta mejlet.
- Urval: intern trafik, partneradministration och känd robottrafik räknas bort och redovisas i kapitel 2.
- Lösningsområden avgörs av sidlistor i modellen (direkt: produkt- och områdessidor, indirekt: artiklar och guider), aldrig av ord i partnernamn. Äldre adresser räknas till sin nuvarande sida och får dagens stadium.
- Grupper under fem besökaridentiteter visas aldrig som siffra, och enskilda partnerprofiler finns aldrig i listor.
- Fast utseende utan säsongsteman. Ingenting sparas eller skickas från appen; en godkänd version bevaras som hämtad fil.
- Inte mätbart i dag: nedladdade rapporter, sparade planer och verktygsaktiviteter per lösningsområde (sessionerna går inte att koppla till sidbesöken).

### Arkiv (2026-12-09)
Förhandsvisningen kan sparas som utkast i `market_insight_reports` (åtgärder `wrapped_insight_save`, `wrapped_insight_list`, `wrapped_insight_open`, `wrapped_insight_approve`, `wrapped_insight_delete`). Ett utkast sparas med siffrorna som gällde när det skapades. En godkänd rapport är låst av en databastrigger och kan varken ändras eller tas bort.
