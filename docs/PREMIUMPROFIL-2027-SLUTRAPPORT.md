# Premiumprofil 2027: slutrapport från kvalitetssäkringen

Datum: 2026-12-07. Gäller förhandsvisningen `/forhandsvisning/premiumprofil/` för Fellowmind, 4PS, B3 Elevate, adbriq, Columbus, Vivicta och Bisqo. Inget är publicerat. Publicerade profiler, Grundprofiler, databas, SEO och integrationer är orörda.

## 1. Så gjordes granskningen

Alla sju profiler öppnades uppifrån och ned på dator (1280 px) och mobil (390 px), med varje produktområde valt i tur och ordning. Kontrollen omfattade avsnitt, bilder, sidbredd, upprepad text, verifieringsdatum, Spara i Min plan, Jämför partner, kontaktformulär och rådgivningsformulär. Formulären öppnades och stängdes utan att skickas. Alla mätanrop stoppades i testet, så inga förfrågningar, bokningar eller CRM-signaler skapades.

## 2. Godkända funktioner

| Kontroll | Resultat |
| :-- | :-- |
| Inledningen på dator och mobil | Godkänd för alla sju. På mobil visas ingen bild, bara färg, logotyp och text. |
| Färger, logotyp och egen inledningsbild | Godkänd. Bisqo använder en bild ur d365.se:s bibliotek, de övriga sex har uppladdade bilder. |
| 1–3 fokusbranscher per produktområde | Godkänd. Branscherna byts vid produktbyte hos Fellowmind, Columbus och Vivicta. |
| Kundstorlek och omsättning per produktområde | Godkänd. Värdena följer valt område. |
| Kundcase skilda från namngivna referenser | Godkänd. Förklaringen om referenser står nu en gång i stället för på varje kort. |
| Inga tomma avsnitt | Godkänd. Avsnitt utan underlag visas inte, till exempel kunder hos B3 Elevate. |
| Verifieringsdatum | Godkänd. Öppnas med tryck på mobil och med Enter från tangentbordet. |
| Spara och ta bort i Min plan | Godkänd på dator och mobil. |
| Jämför partner | Godkänd. Jämförelsesidan öppnas med partnern förvald. |
| Kontakt | Godkänd. Formuläret öppnas för rätt partner. Kontaktpersoner visas en gång med sina roller. |
| Rådgivning | Godkänd. Thomas porträtt och formulär i det redaktionella avsnittet samt en länk dit efter de avslutande stegen. |
| INSIDE och Partnernytt | Godkänd för 4PS och Vivicta (INSIDE) och för alla med nyheter. |
| Bilder | Alla laddas. Inga trasiga bilder och ingen sida är bredare än skärmen. |
| Publicerad profil, Grundprofil | Oförändrade. Kontrollerat på `/partner/bisqo/` och `/basic/be-terna/`. |

## 3. Ändrat i det här varvet

- Kompetenskorten har ingen numrering och antalet följer partnerns innehåll. Punkter som redan står i inledningen visas inte en gång till.
- Leveransstegen visar bara rena uppgifter. Meningar som är antaganden eller noterar vad som saknas ("troligen", "indikerar", "beskrivs inte närmare i underlaget") tas bort. Ett steg utan underlag visas inte. Källraden lyder nu "enligt partnerns profiluppgifter".
- Paketerade erbjudanden finns som valfri del, med Bisqos FastTrack och Elevate som pilot (se avsnitt 6).
- Varje partner har två egna frågor inför beslutet, före de allmänna.
- adbriqs kunder, som är registrerade på en enda rad, visas som en kund per kort.

## 4. Kvarvarande fel och svagheter

| Vad | Bedömning |
| :-- | :-- |
| Kontaktformulärets rubrik använder det registrerade namnet ("Bisqo AB", "4PS Construction Software AB") | Befintligt formulär, inte ändrat. Kan lämnas. |
| INSIDE-videons förhandsbild är lågupplöst | Visas nu mindre i förhandsvisningen så att den inte blir suddig. |
| 4PS: ett Partnernytt-inlägg har hashtaggar som rubrik | Rättas i redaktionen, inte i mallen. |
| Jämförelsesidan skriver "Lägg till i kortlista" | Befintlig sida, utanför det här arbetet. |
| En varning i utvecklingsläget från sajtens meny | Fanns sedan tidigare och syns inte för besökare. |

## 5. Datagap per partner

| Partner | Saknas eller behöver rättas |
| :-- | :-- |
| Fellowmind | Business Central har ett kundcase av åtta kunder. Texterna växlar mellan "vi" och "partnern" mellan produktområdena. |
| 4PS | Fem namngivna kunder men inget enskilt kundcase, bara partnerns kundsida. Foto på kontaktpersonen saknas. Förvaltningstexten bestod delvis av antaganden. |
| B3 Elevate | Inga kunder eller referenser registrerade. En punkt säger "kontor på flera orter" medan ett kontor (Stockholm) är registrerat. Punkten visas inte i förhandsvisningen men bör rättas. |
| adbriq | Kunderna är registrerade på en rad. Inga enskilda kundcase. Foto på kontaktpersonen saknas. |
| Columbus | Särskiljande egenskaper, "överväg andra alternativ" och AI-profil saknas. Business Central saknar kunder. Foton på kontaktpersonerna saknas. |
| Vivicta | Egen branschlösning är registrerad på "Logistik & Transport", som inte matchar branschen "Transport & Logistik", så den länkas inte från branschkortet. Foton på kontaktpersonerna saknas. |
| Bisqo | Två namngivna kunder, inget kundcase. Egen uppladdad inledningsbild saknas. Paketerade erbjudanden är sammanställda av d365.se och inte bekräftade av Bisqo. |

Gäller alla sju: huvudbudskap, ingress, de tre egenskaperna i inledningen och de partnerspecifika frågorna är redaktionella förslag som inte är bekräftade av partnerna. Färgerna är avlästa från partnernas webbplatser.

## 6. Paketerade erbjudanden, förslag

En valfri del med rubriken "Hitta rätt väg framåt med [partner]". Den visas bara för partner som har dokumenterade paket och bara under rätt produktområde.

- Innehållet sammanställs av d365.se från partnerns egna publika sidor. Partnern registrerar ingenting.
- Varje paket visar namn, en kort beskrivning, vem det passar, vad som ingår enligt partnern och en länk till partnerns sida.
- Källa och datum står vid rubriken, tillsammans med att texten inte är granskad av partnern. Inga priser anges.
- Uppgifterna ligger i en redaktionell lista i koden (`src/data/partnerPackagedOffers.ts`). Ingen databastabell har lagts till.

Pilot: Bisqos FastTrack (`bisqo.se/fast-track-business-central/`) och Elevate (`bisqo.se/elevate-business-central/`), lästa 2026-12-07. Delen behövs inte för lansering.

## 7. Bildmaterial

- Inledningsbilden är märkt "Illustrationsbild" och branschbilderna har raden "Bilderna är illustrationer ur d365.se:s bildbibliotek". Inga bilder presenteras som kunder, medarbetare eller projekt.
- Biblioteket har flera bilder per bransch och varje Premiumpartner får sin egen bild per bransch.
- Retail & E-handel visar butik och e-handel utan kläder. Tyg, läder och plagg hör till Mode, Sport & Textil.
- Ingen bild visas större än sin upplösning, utom INSIDE-videons förhandsbild som nu visas mindre.

## 8. Tekniska beroenden

| Område | Bedömning |
| :-- | :-- |
| Grundprofiler | Egen sida och egen mall. Påverkas inte. |
| Adresser, SEO och sitemap | Samma adresser som i dag. Titel, beskrivning och strukturerad data ligger kvar i profilsidan. Sidans huvudrubrik ändras från registrerat namn till varumärkesnamn ("Bisqo AB" blir "Bisqo"), vilket är en liten ändring. Förhandsvisningen är noindex och finns inte i sitemap. |
| Matchning och ordning | Mallen läser bara uppgifter. Inget urval, ingen ordning och ingen bedömning ändras. Premium ger ingen fördel i relevansordningen. |
| Partnerjämförelse och Min plan | Samma funktioner och samma länkar som i dag. |
| Förfrågningar och sajtens CRM-flöden | Samma formulär och samma händelser. Klick på kundcase mäts som tidigare. |
| Besöksmätning och stadier | Följer adressen, som inte ändras. |
| Externa datavyer | Databasen är orörd. |

Tre saker att lösa vid införandet:

1. De 13 Premiumpartner som inte är piloter saknar färger, bild och texter för inledningen. De behöver antingen behålla dagens profil eller få en neutral inledning.
2. Publicerade profiler visar i dag utökade kompetenser, event, publika källor och redaktionella frågor och svar. De delarna behöver en bestämd plats i den nya ordningen.
3. Inledningsbilden bör laddas med hög prioritet så att sidan inte upplevs långsammare.

## 9. Föreslagen produktionsimplementation

1. Thomas godkänner texter och frågor. Partnerna får se sin inledning.
2. Den nya profilen slås på för de sju piloterna på deras befintliga adresser. Övriga Premiumprofiler behåller dagens utseende.
3. Samma granskning körs mot de publicerade sidorna, inklusive förrenderad sida och delningsbilder.
4. Övriga 13 Premiumpartner läggs till i omgångar när deras inledning är klar.

## 10. Återställning

Den nya profilen styrs av en inställning per partner i koden. Tas inställningen bort visar partnern dagens profil igen. Inga uppgifter flyttas eller ändras i databasen, så en återställning kräver bara en ny publicering.

## 11. Acceptanstest

| Punkt | Status |
| :-- | :-- |
| Inledningen fungerar på dator och mobil | Klar |
| Rätt färger och logotyp | Klar, färgerna inte bekräftade av partnerna |
| Relevant egen inledningsbild | Klar för sex, Bisqo har biblioteksbild |
| 1–3 fokusbranscher visas rätt | Klar |
| Kundcase och referenser hålls isär | Klar |
| Inga tomma avsnitt eller onödiga upprepningar | Klar |
| Spara och ta bort i Min plan | Klar |
| Partnerjämförelse | Klar |
| Produktväxling visar rätt information | Klar |
| Kontakt går till rätt kontaktperson | Klar, formuläret inte skickat |
| Rådgivningen fungerar | Klar, formuläret inte skickat |
| Befintliga adresser och SEO bevaras | Bedömt, testas på riktigt vid införandet |
| Grundprofiler påverkas inte | Klar |
| Premium påverkar inte relevansordningen | Klar |
| CRM och besöksmätning fungerar | Bedömt, testas på riktigt vid införandet |
| Alla sju profiler kvalitetssäkrade | Klar, på dator och mobil |
