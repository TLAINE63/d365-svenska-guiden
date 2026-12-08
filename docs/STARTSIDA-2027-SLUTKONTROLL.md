# Startsida 2027, slutliga justeringar och slutkontroll

Kontrollerad 2026-12-08. Endast förhandsvisningen (/forhandsvisning/startsida/) är ändrad. Publicering inväntar Thomas klartecken.

## Genomförda justeringar
- Ingressen: "Ska ni välja ett nytt CRM- eller affärssystem (ERP), hitta rätt partner eller utveckla er befintliga Dynamics 365-lösning?" Ordföljden följer sajtens språkregel (CRM- eller affärssystem (ERP)). Raden om AI och agenter står kvar.
- Tre korta budskap under huvudknappen: Köparens perspektiv, Kostnadsfri vägledning, Ni väljer själva nästa steg. Visas på dator och surfplatta, dolda på mobil så att situationskorten inte trycks nedåt. Inledningens höjd är oförändrad (743 px), raden använder den tidigare tomma ytan.
- Rådgivningskortets knapp: "Ställ en fråga till Thomas". Den publicerade startsidans knapp är orörd.
- AI-sektionen cirka 18 % lägre (305 px på dator), samma illustration.
- "Förhandsvisning granskad 2026-12-08" borttagen.
- Michael Uhman: stavningen behålls enligt Thomas svar 2026-12-08.
- Datum fortsatt ÅÅÅÅ-MM-DD. Produktområden, branschlänkar, Min plan, Aktuellt, Partnernytt och INSIDE oförändrade.

## Slutkontroll

| Punkt | Resultat |
|---|---|
| Dator 1280 och 1440, mobil 390 | Ingen sidöverbredd, inga körfel. Höjd 4 067 px (dator), 8 847 px (mobil). |
| Länkar och knappar | 33 länkar till 30 unika interna adresser, alla öppnade en riktig sida. En extern länk (kalenderbokning), inte klickad. |
| Aktuellt, Partnernytt, INSIDE | Alla tre moduler visade publicerat innehåll hämtat live. |
| Rådgivning | Formuläret "Ställ en fråga till Thomas Laine" öppnades. Inget skickades. |
| Behovsguide | Huvudknappen öppnade /kom-igang/ med första frågan. |
| Nyhetsbrev | Inskick stoppades med förhandsvisningsmeddelandet på dator och mobil, ingen prenumeration skapades. |
| Händelsespårning | Inga mät- eller formuläranrop från förhandsvisningen (skyddet är avsiktligt). 4 tester för skyddet godkända. Vid publicering används startsidans befintliga händelser. |
| SEO och metadata | Förhandsvisningen är noindex och saknas i sitemap. Vid publicering ska den nya sidan överta startsidans nuvarande titel, beskrivning, canonical och strukturerade data; det är inte gjort ännu. |
| Tillgänglighet | En h1, ingen hoppad rubriknivå, alla bilder har alt-text, alla länkar och knappar har läsbart namn. Kontrast och skärmläsare är inte testade manuellt. |
| Laddning | Sex bilder i sidinnehållet mot tidigare långa startsidan; bilder nedanför inledningen laddas först vid behov. Ingen mätning i publicerad miljö är gjord. |
| Återställning | Nuvarande startsida (Index) är orörd. Publiceringen görs som ett byte av vilken sida som visas på "/", och kan backas genom att byta tillbaka. |
| Orört | Toppmeny, huvudmeny, partnerprofiler, partnerdata, köpstadier, matchning och CRM. |

Inte kontrollerat: fysisk iPhone, extern kalenderlänk, manuell skärmläsartest, laddtid i publicerad miljö.

## Införd 2026-12-08

På Thomas begäran är designen införd som ordinarie startsida ("/"). Publicering görs separat.
- Startsidan har kvar titel, beskrivning, canonical, delningsbild, Organization- och WebSite-data samt granskningsdatum 2026-12-08.
- Frågor och svar som strukturerad data är borttagna, eftersom de fem frågorna inte längre visas på sidan.
- Klick mäts med startsidans befintliga händelser (huvudknapp, situationskort, verktyg, lösningar, branscher, Min plan).
- Förhandsvisningens spärrar för mätning, formulär och nyhetsbrev är borttagna. /forhandsvisning/startsida/ leder till startsidan.
- Återställning: den tidigare startsidan finns i versionshistoriken före denna ändring.
