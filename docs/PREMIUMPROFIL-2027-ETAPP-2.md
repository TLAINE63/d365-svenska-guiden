# Premiumprofil 2027: utrullning etapp 2

Datum: 2026-12-07. Publicerat samma dag för B3 Elevate, adbriq, Columbus och Vivicta. Fellowmind, 4PS och Bisqo ligger kvar från piloten. Sju Premiumprofiler visar nu den nya profilen, 13 visar föregående version och Grundprofilerna är oförändrade.

## A. Publicering och produktionskontroller

Aktiveringen styrs per partner i `src/data/premiumProfileRollout.ts`. Återställning: ta bort partnerns slug ur `ACTIVE_PROFILES` och publicera. Inga uppgifter i databasen berörs.

De partnerspecifika frågorna för de fyra är inte godkända, så de visar bara de allmänna frågorna under "d365.se:s frågor att ställa inför beslutet".

Kontrollerat på d365.se, dator (1280 px) och mobil (390 px), med alla skrivande anrop stoppade:

| Kontroll | B3 Elevate | adbriq | Columbus | Vivicta |
|---|---|---|---|---|
| Adress svarar med ny profil i förrenderad sida | Ja | Ja | Ja | Ja |
| Titel och canonical oförändrade, ingen noindex | Ja | Ja | Ja | Ja |
| En h1, ingen sidledsrullning, inga trasiga bilder | Ja | Ja | Ja | Ja |
| Strukturerad data (WebPage, Organization, BreadcrumbList) | Ja | Ja | Ja | Ja |
| Verifieringsmärket öppnar förklaringen | Ja | Ja | Ja | Ja |
| Spara och ta bort i Min plan | Ja | Ja | Ja | Ja |
| Jämförelselänk med rätt partner | Ja | Ja | Ja | Ja |
| Kontaktformulär öppnas med rätt partner och produkt | Ja | Ja | Ja | Ja |
| Rådgivningsformulär öppnas med partnern som sammanhang | Ja | Ja | Ja | Ja |
| Sidan klar (dator) | 1,5 s | 1,2 s | 1,3 s | 1,1 s |
| Tyngsta bild | 173 kB | 236 kB | 224 kB | 170 kB |

Noterat: adbriq visar etiketten "Mode, Sport & Textil · Byggd för Business Central" på två ställen. Organization finns två gånger i strukturerad data hos B3 Elevate, Columbus och Vivicta, se avsnitt D.

## B. Kontaktförfrågningar och CRM

Det finns ingen separat testmiljö och inget testläge. Samma databas och samma mejlutskick används i förhandsvisningen och på d365.se. Därför gjordes kontrollen så här.

### Rådgivning: provad hela vägen (godkänt av Thomas)

Ett testärende skickades 2026-12-07 20:57 UTC från Fellowminds profil, med Thomas adress, företaget "TESTÄRENDE d365.se" och produkten Business Central.

| Steg | Resultat |
|---|---|
| Formuläret tog emot ärendet | Ja, svar 200 |
| Rådgivningsärende skapat | Ja, status ny, ursprung partnersökning, knappen "Få hjälp att välja partner", med partner Fellowmind och produkt Business Central |
| Förfrågan skapad och kopplad till ärendet | Ja, markerad som rådgivning, status förfrågan, källa d365.se |
| Partner berörd | Nej, noll partnerrader och inget partnermejl i den här vägen |
| Signal till CRM | Ja, en händelse "formulär inskickat, rådgivning" med företagsdomänen dynamicfactory.se |
| Typ i CRM-exporten | "radgivning" enligt exportens regler |
| Mejl | Två mejl skickas direkt: ett till Thomas och en kvittens till avsändaren. Inga fel loggades. Den här vägen skriver inte i mejlloggen, så leveransen bekräftas av att Thomas fått de två mejlen. |
| Städning | Ärendet, förfrågan och CRM-signalen är borttagna. Kontrollräkning visar noll kvar. |

Mätningsanropen i webbläsaren var stoppade under testet, så ingen teststatistik skapades.

### Partnerkontakt: mottagare kontrollerad, inget skickat

Kedjan enligt koden: formuläret sparar en förfrågan, köparen får ett mejl med bekräftelselänk och Thomas får en avisering. Partnern får mejl först när köparen trycker på "Bekräfta och skicka förfrågan". Mottagaren är produktområdets kontaktadress och annars partnerns huvudadress, med Thomas på kopia.

Mottagare kontrollerade mot aktuella uppgifter, utan att något skickades:

| Partner | Business Central | F&SCM | CRM |
|---|---|---|---|
| Fellowmind | Caroline Rasmussen | Katarina Pärsson | Andreas Khemiri |
| 4PS | Anders Östby | | |
| Bisqo | huvudadressen (Daniel Vesterberg) | | |
| B3 Elevate | | | huvudadressen (Daniel Cato) |
| adbriq | Martin Rosenqvist | | |
| Columbus | Ola Bellring | Kjetil Vetlejord | Magnus Sundberg |
| Vivicta | Anton Persson | Peter Andersson | Peter Andersson |

Alla adresser ligger på partnerns egen domän.

Inte provat: själva utskicket till en partner. Det kräver Thomas separata godkännande. Bekräftelsesteget har aldrig använts i verklig drift (inga bekräftelser finns registrerade), så det är den del av kedjan som är minst beprövad.

Iakttagelser utan ändring:

- En förfrågan räknas i statistik och export redan när den skickas in, före köparens bekräftelse. Inskickad är alltså inte samma sak som levererad till partnern.
- United Hours saknar e-postadress. En kontaktförfrågan dit skulle inte kunna levereras.

### Jämförelsehändelser

Kontrollerat i lagrade händelser för de senaste 28 dagarna: 17 jämförelsevisningar och 3 tillagda i jämförelse, alla med partnerns namn och id. Måtten kan alltså redovisas per partner. Händelsen "jämförelsesidan öppnad" saknar partner, vilket är väntat. Sparad partner bär också partnerns namn.

### Testdata och verkliga signaler

Det finns ingen markering för testärenden i formulär, statistik eller export. Tills vidare gäller arbetssättet: tester görs med Thomas adress, märks TESTÄRENDE och raderna tas bort direkt. En bestående testmarkering kräver en ändring i CRM-exporten och ingår inte i detta steg.

## C. Resterande 13 Premiumprofiler

Inventeringen per partner finns i `docs/PREMIUMPROFIL-2027-INVENTERING-13.md`. Samlad förhandsvisning: `/forhandsvisning/premiumprofil/`, med en sida per partner. Sidorna indexeras inte och finns inte i sitemap. Ingen av de 13 är aktiverad.

Varje partner har fått ett förslag på huvudbudskap, ingress, tre särskiljande egenskaper, två frågor, avlästa färger och en egen illustrationsbild. Alla 13 är kontrollerade på dator och mobil utan sidledsrullning eller fel.

Behöver kompletteras före granskning: Texus och United Hours (ingen beskrivning, inga kunder, ingen kontaktperson). Logotyp saknas för Texus, United Hours och Update Affärssystem. Texus har en webbadress i logotypfältet, vilket ger en trasig bild även på dagens publicerade profil.

## D. SEO-inventering av produktspecifika partneradresser (inga ändringar gjorda)

Adresserna har formen `/partner/<partner>/<produkt>/` med tre produktdelar: `business-central`, `finance-supply-chain` och `crm`. Det finns 25 sådana adresser fördelade på 18 av de 20 Premiumprofilerna. Texus och United Hours har inga.

| Område | Nuläge |
|---|---|
| Indexeringsstrategi | Ingen uttalad. Adresserna är inte spärrade men inte heller anmälda. |
| Förrenderad HTML | Saknas. En sökmotor utan JavaScript får sajtens startsida: startsidans titel, h1 och canonical. |
| Titel | Sätts i webbläsaren: "Fellowmind – Business Central-partner". |
| Metabeskrivning | Mallbaserad per partner och produkt, hämtas inte från produktens egen beskrivning. |
| H1 | Partnerns namn, inte produktspecifik. |
| Canonical | Pekar på produktadressen själv när den väl sätts i webbläsaren. |
| Sitemap | Bara huvudprofilerna finns med, inga produktadresser. |
| Strukturerad data | WebPage per produkt, men organisationen och brödsmulan pekar på huvudprofilen. |
| Delningsbild | Partnerns logotyp, samma för alla produktområden. |
| Unikt innehåll | Fokusbranscher, kundstorlek, omsättning, uppdrag, kunder, kontaktperson, leverans och egna lösningar byts per produkt. Inledning, kompetenser, publika källor, frågor och svar och d365.se:s analys är gemensamma. Produktens egen beskrivning finns i uppgifterna men visas inte i den nya profilen. |
| Duplicering | Organization finns två gånger hos de tio partner som har utökade kompetenser, från två olika delar av sidan utan gemensam identitet. En äldre partneradress med produktdel tappar produktdelen vid omdirigering. En okänd produktdel kan ge metadata för en produkt och innehåll för en annan. |

Underlag per produktadress (fem delar: beskrivning, branscher, kunder, leveransprofil, kontakt):

- Rikt underlag, 17 adresser: Fellowmind (3), Vivicta (3), Columbus (2), Nexer (2), 4PS, adbriq, Bisqo, CRMK, Dizparc, Implema, Modia, Norra Commerce Partner.
- Medel, 8 adresser: B3 Elevate, InBiz, NAB Solutions (2), Point Taken, Sirocco Group, Update Affärssystem.

Förslag, att besluta separat:

1. Partner med ett enda produktområde (13 av 18) får ingen egen produktsida i sök. Produktadressen pekar med canonical på huvudprofilen, som i stället får produkten i titel och beskrivning. Det ger inga dubbletter.
2. Partner med flera produktområden (Fellowmind, Vivicta, Columbus, Nexer, NAB Solutions, 12 adresser) får förrenderade produktsidor, men bara där underlaget är rikt: egen titel, beskrivning ur produktens egen text, h1 med produkten, canonical till sig själv och plats i sitemap. NAB Solutions väntar tills underlaget är kompletterat.
3. Produktens egen beskrivning visas överst på produktsidan, så att det unika innehållet kommer först.
4. Organisationsuppgifterna slås ihop till en post med gemensam identitet.
5. Okända produktdelar och äldre adresser leds till rätt sida.

## E. Databaskapacitet (ingen uppgradering gjord)

Mätvärden 2026-12-07:

| Mätvärde | Värde |
|---|---|
| Databas och anslutningspool | Uppe, inga omstarter |
| Minne | 65 % använt |
| Datadisk | 8 % använd, databasen är 308 MB |
| Samtidiga anslutningar | 15 av 60 |
| Poolklienter | 1 av 200 |
| Varningar om resursbrist, 48 timmar | Inga |
| Svarstid, de sex tyngsta frågorna | 9 till 32 ms i snitt, enstaka toppar på 0,7 till 1,9 s |
| Schemalagda jobb | Tio. Nio körs en gång per dygn eller månad, ett körs var femte minut. |
| Faktiska kapacitetsproblem | Inga observerade |
| Processorbelastning | Redovisas inte av de mätverktyg som finns här |

Bedömning: mätvärdena motiverar ingen uppgradering nu. Minnet är det värde som ligger närmast en gräns och bör följas. Den fråga som tar mest databastid totalt är läsningen av besöksloggen (cirka 95 000 anrop), följt av partnerlistan som hämtas vid varje sidvisning. Om belastningen ökar är det billigare att minska de anropen än att uppgradera.

## F. Avgränsning

Inte ändrat: Grundprofiler, partneravtal, matchning, relevansordning, stadieklassificering, CRM-logik och externa datavyer. Inga nya designfunktioner.

## Öppna punkter för Thomas

1. Granska de 13 förhandsvisningarna, en i taget.
2. Godkänna eller justera frågorna för B3 Elevate, adbriq, Columbus och Vivicta.
3. Besluta om ett skarpt test av partnerkontakt, som når en partner.
4. Besluta om SEO-förslaget i avsnitt D.
5. Komplettera Texus och United Hours samt logotyper för tre partner.
