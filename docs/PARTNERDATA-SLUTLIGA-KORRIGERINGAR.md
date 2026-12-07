# Slutliga korrigeringar efter partnerdatarevisionen

Datum: 2026-12-08. Inget är publicerat på d365.se. Inga partneruppgifter har ändrats. Partnerkontakttestet är fortsatt pausat.

## Rättelse av den kompletterande revisionen

Den kompletterande revisionen (2026-12-08) innehöll uppgifter som inte var kontrollerade:

- Motiveringarna i SEO-tabellen (till exempel hänvisningar till beslut och "egen division") var inte belagda. De är borttagna. Urvalet av de elva egna sidorna är Thomas godkännande 2026-12-07 och har ingen koppling till avtal eller Premiumstatus.
- Uppgiften om "92 testfiler, över 400 testfall" var inte från en körning. Faktiska siffror står nedan.
- Stegen om leveransmodell och förrendering var bedömda ur kod, inte testade.
- Registret har 22 publicerade partnerprofiler, inte 20. Caridea IT och Cepheo är publicerade men saknar uppgifter om kundstorlek, omsättning och branscher.

## Del A och tvingande regel: sammanhängande målgruppsintervall

Skydd som redan fanns: profileringslänken och administrationens partnerformulär använder `toggleContiguousRange()` (högst tre val i rad, ett mellanliggande val kan inte tas bort).

Skydd som saknades och nu finns:

- Databasregeln `partner_segment_ranges_validate` på partnerregistret och på partnernas inskick. Den avvisar okända intervallvärden och luckor, var för sig per produktområde och dimension, oavsett om ändringen kommer från profileringslänken, administrationen, en import eller annan automatik. Regeln kontrollerar bara val som läggs till eller ändras och fyller aldrig i något.
- Gemensam presentation i `src/lib/segmentRange.ts`. `targetSegment()` slog tidigare ihop lägsta och högsta val även över en lucka. Nu slås bara sammanhängande intervall ihop, luckor i äldre data visas uppdelat och ett ensamt ">5.000" skrivs "över 5 000 anställda".

Läsande kontroll av alla 88 partner i registret (78 produktområden hos 43 partner med produktvisa uppgifter, 156 val):

| Kontroll | Resultat |
|---|---|
| Icke sammanhängande intervall | 0 |
| Ogiltiga intervallvärden | 0 |
| Fler än tre val | 0 |
| Kundstorlek och omsättning som skiljer sig två steg eller mer | 0 |
| Val som saknas | 66 av 156, varav 14 hos publicerade profiler (Caridea IT, Cepheo, Texus, United Hours) |

Acceptanstest mot databasen med en isolerad testpartner, hela testet tillbakarullat: enskilt intervall accepterat, flera sammanhängande accepterat, lucka i anställda avvisad, lucka i omsättning avvisad, lucka i ett annat produktområde avvisad, okänt värde avvisat, ändring av annat fält accepterad, inskick med lucka avvisat, tomt val accepterat.

Kvar att känna till: administrationens flik för dataluckor föreslår standardvärden i ett utkast som redaktören själv sparar; inget sparas automatiskt. Grundprofilernas observerade storlekar är redaktionella iakttagelser i ett annat fält och omfattas inte av regeln. Felmeddelandet från databasregeln visas som ett allmänt fel i administrationen.

## Del B: skydd mot inaktuella redaktionella texter

`src/lib/editorialCopyCheck.ts` jämför rubrik, ingress, punkter och partnerspecifika frågor med partnerns aktuella uppgifter (produkter, branscher, kundstorlek, geografi, antal kontor, Power Platform). Profilen läser partnerns uppgifter direkt ur registret, så skyddet verkar i samma stund som partnern ändrar:

1. Strukturerade delar uppdateras som tidigare.
2. Ett påstående utan stöd visas inte.
3. En dold rubrik ersätts av "Partner för <registrerade produktområden>." och en dold ingress av "Levererar i <registrerad geografi>, enligt partnerns registrerade uppgifter." Utan registrerade uppgifter visas ingenting.
4. `bun scripts/check-editorial-partner-copy.ts` listar samma texter för redaktionen (`--strict` avbryter med fel).
5. Ingen text genereras med AI.

Färger, logotyp, bild och design är orörda. I dag flaggas ingen text, så ingen profil ser annorlunda ut. Två felaktiga träffar i kontrollen är rättade ("Konsultbolag" om partnern själv och verbet "byggs").

Borttagen produkt: fliken, produktens kontaktperson och branschtexter försvinner eftersom de läses ur partnerns uppgifter. Rättat nu: en godkänd produktsida behöll sin egen söktitel och sin plats i sajtkartan även om partnern tagit bort produkten.

Begränsning: kontrollen bygger på ordlistor. Den kan dölja en korrekt text (då visas reservformuleringen) och den kan missa ett påstående med ovanlig formulering. Kompetenser kontrolleras bara för Power Platform.

## Del C: SEO

Fullständig tabell med faktiska titlar, beskrivningar, H1, canonical och sajtkartestatus ur den byggda sidan: `premiumprofil-granskning/produktadresser-seo.csv`.

- 32 produktadresser, alla förrenderade med partnerns eget innehåll och rätt partnernamn i H1.
- 11 egna sökbara sidor med egen canonical och plats i sajtkartan. Längsta titel 55 tecken, längsta beskrivning 153 tecken.
- 21 adresser pekar på huvudprofilen och står inte i sajtkartan. De har huvudprofilens allmänna titel och beskrivning.
- CRM-sidorna för CRMK och Vivicta visar tre fokusbranscher fast Sales och Service tillsammans har fyra. Det följer regeln om högst tre.

Vad som händer när en partner ändrar sina uppgifter:

| Del | Uppdateras | Underlag |
|---|---|---|
| Profilen för besökare | Direkt, läses ur registret | Kontrollerat i webbläsaren |
| Titel och beskrivning i webbläsaren | Direkt | Bedömt ur kod |
| Förrenderad HTML, sajtkarta, tillagda och borttagna produktadresser | Vid nästa publicering | Kontrollerat i lokalt bygge |
| Avisering till söktjänster | Dagligen från den publicerade sajtkartan, aldrig vid bygge | Bedömt ur kod |

Förslag, inte byggt: en automatisk publicering när partneruppgifter ändras kräver att sajten kan byggas och publiceras utan att någon trycker på Publicera. Det minsta säkra steget är att Redaktionen visar "ändrat sedan senaste publicering" per partner (jämförelse mellan registret och den publicerade ögonblicksbilden), så att publiceringen görs samma dag. Renderingsarkitekturen är orörd.

## Del D: Redaktionen, inventering inför arbetskö

Finns redan och kan återanvändas:

- Kortet med partnerns senaste uppdatering och senaste verifiering, med markeringen "Behöver kontroll" (Partners-fliken).
- Granskningskön för partnerns ändringar (`partner_review_changes`) med beslut per ändring.
- Fliken för dataluckor i administrationen.
- Kontrollen av redaktionella texter (Del B) och intervallkontrollen (`segmentRangeIssues`).
- Kontaktvägsspärren för partner utan registrerad mottagare.

En arbetskö kan byggas som ett kort i Partners-fliken som bara visar rader med avvikelse: ändrad efter verifiering, dold redaktionell text, saknad kontaktväg, intervallfel, ändrad sedan senaste publicering. Ingen ny tabell behövs. Inte byggt, väntar på godkännande.

## Del E: slutkontroll

- Hela testsviten: 204 testfiler, 2 359 tester. 2 357 godkända, 2 underkända. De två underkända rör inte ändringarna: en menylänk till /systemkollen/ som saknar sida, och att Konsulttjänster har sex partner men fem bilder.
- Nya tester: `segmentRange.test.ts` (7), `editorialCopyCheck.test.ts` (5), `removedProduct.test.ts` (2), ett nytt fall i `partnerProductSeo.test.ts`.
- Webbläsaren: alla 32 produktadresser hos de 22 publicerade profilerna. Kundstorlek, omsättningsspann, rubrik och ingress stämde med partnerns uppgifter på samtliga, ingen sida var bredare än skärmen och inga sidfel.
- Matchning, filtrering, jämförelse, Grundprofiler, CRM-exporter och externa vyer är inte ändrade i kod. De är inte testade en och en i webbläsaren.

Ändrade filer: `src/lib/segmentRange.ts`, `src/lib/premiumCard.ts`, `src/lib/premiumProfileView.ts`, `src/lib/editorialCopyCheck.ts` (ny), `src/lib/partnerProductSeo.ts`, `src/components/partner/PremiumProfile.tsx`, `PartnerQuickFacts.tsx`, `PartnerDecisionOverview.tsx`, `PartnerAiInsights.tsx`, `scripts/check-editorial-partner-copy.ts`, `scripts/generate-sitemap.mjs`, databasregeln `0088_partner_segment_ranges_validate`, samt testerna ovan.
