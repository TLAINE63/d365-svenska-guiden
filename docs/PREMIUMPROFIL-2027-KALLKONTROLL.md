# Premiumprofil 2027: källkontroll av alla 20 profiler

Kontrollerad 2026-12-07 mot principen "Partnern äger sina fakta, d365.se äger presentationen".
Inga partneruppgifter, ingen matchning och inga integrationer har ändrats.

## Sammanfattning

- Alla strukturerade uppgifter i profilen läses direkt ur partnerregistret: produktområden, applikationer, fokusbranscher per produktområde, kundstorlek, omsättning, geografi, kontor, leveransmodell, förvaltning, egna lösningar, kontaktpersoner och kundreferenser. Det finns ingen egen uppsättning för den nya designen.
- Samma register används av partnersökning, filtrering, jämförelse, partnerguide, matchning och Min plan.
- Det som ligger fast i presentationen är bara redaktionellt: rubrik, ingress och tre punkter i inledningen, bilder, färger, d365.se:s frågor samt Bisqos två paketerade erbjudanden (med källänk). Inget av detta läses av filtrering, rankning eller matchning.
- Inledningens redaktionella text är märkt "sammanställda av d365.se och inte bekräftade av partnern".

## Avvikelser

### 1. AI-skrivna texter visades som partnerns egna (rättat)

Avsnittet "Det här utmärker partnern" och "Därför väljer kunder ..." hade källraden "Partnerns egen beskrivning" även när texten i registret är märkt som AI-sammanställd (2026-07-02). Det gäller 11 partner: 4PS, adbriq, B3 Elevate, Bisqo, Fellowmind, InBiz, Modia, NAB Solutions, Nexer, Sirocco Group och Vivicta.

Rättat: dessa texter har nu källraden "Sammanställt av d365.se med AI-stöd". Texterna är oförändrade. Om en partner har godkänt sin text behöver märkningen i registret tas bort för den partnern.

### 2. Inledningstexter som inte följde partnerns registrerade uppgifter

| Partner | Text | Registrerat av partnern | Åtgärd |
| --- | --- | --- | --- |
| Implema | "tillverkning, handel och life science" | Tillverkning, Life Science, Transport & Logistik | Rättat till "tillverkning, life science och transport" |
| NAB Solutions | "grossister, tillverkande företag och uthyrning" | Grossist, Finans, Uthyrning, Konsulttjänster | Rättat till "grossister, konsultbolag och uthyrningsverksamhet" |
| Texus | "Tillverkning och distribution" | Tillverkningsindustri | Rättat till "Tillverkande industri" |
| Columbus | "Tillverkning, retail och distribution" | Tillverkning, Retail, Livsmedel, Mode, Life Science (distribution saknas) | Väntar på beslut (godkänd text) |
| Columbus | "Business Central och F&SCM" | Även CRM är registrerat | Väntar på beslut (godkänd text) |
| Vivicta | "Industri, transport och energi" | Tillverkning, Transport, Telekom, Jordbruk & Skog, Offentlig sektor (energi saknas) | Väntar på beslut (godkänd text) |
| Bisqo | "Business Central och Power Platform" | Business Central, Power BI, Copilot (Power Platform saknas) | Väntar på beslut (godkänd text) |
| Bisqo | "i Norden" | Sverige, Norden, Europa, Globalt | Väntar på beslut (godkänd text) |

### 3. Uppgifter som inte kommer från partnerns profileringslänk

Besked från Thomas 2026-12-08: alla Premiumpartner utom United Hours, Texus och Update Affärssystem har själva lagt in sina uppgifter via profileringslänken. Bisqo, InBiz, Point Taken och Vivicta räknas därför som partnerregistrerade, även om inskicket inte är kopplat i registret. Samma dag rättades fem inledningstexter efter partnernas egna uppgifter (4PS, Columbus, Bisqo, Modia, Norra Commerce Partner) och kontrollen `scripts/check-editorial-partner-copy.ts` jämför nu även kundstorlek. Registret visar ett inskick för Update Affärssystem 2026-11-12, vilket avviker från beskedet och bör stämmas av.

| Partner | Iakttagelse |
| --- | --- |
| Texus | Produktområde (F&SCM) och bransch (Tillverkningsindustri) inlagda av d365.se på Thomas uppdrag 2026-12. Ingen inskickning från partnern. Övrigt i profilen är publikt sammanställt (Infor M3, Kinra-koncernen, "fler än tio länder"). Står som Verifierad i registret. |
| United Hours | Produktområden (F&SCM, Commerce) och bransch (Retail & E-handel) inlagda av d365.se på Thomas uppdrag 2026-12. Ingen inskickning från partnern. Ingen kontaktväg registrerad. Står som Verifierad. |
| Bisqo, InBiz, Point Taken | Ingen inskickning via profileringslänken finns kopplad till partnern i registret. Uppgifterna är inlagda via administrationen. |
| Vivicta | En länk är markerad som inskickad 2026-03-19, men ingen inskickning är kopplad till partnern. |

Eftersom Texus och United Hours bransch- och produktuppgifter används i filtrering och matchning bör partnerna bekräfta dem via sina profileringslänkar.

### 4. Övrigt

- Bisqo: partnerns övergripande branscher (Grossist, Retail) skiljer sig från branscherna för Business Central (Grossist, Tillverkning). Profilen visar produktområdets.
- Om ett produktområde saknar egna branscher visar den gemensamma produktvyn partnerns övergripande branscher i stället. Det inträffar inte för någon av de 20 i dag, men är ett lån mellan nivåer som bör tas bort eller godkännas.
- Inledningens tre punkter upprepar ibland registeruppgifter i ord ("Sju kontorsorter", "Över 50 medarbetare", produktnamn, kontorsorter). De stämmer i dag för alla 20 men följer inte med automatiskt när partnern ändrar. Det finns ännu ingen automatisk flaggning av detta.

## Slår partnerns ändringar igenom?

Ja, enligt genomgång av koden; inget skarpt test är gjort eftersom det hade krävt en ändring i en partners uppgifter.

- En publicerad partners ändringar via profileringslänken sparas direkt i registret och loggas som godkända (beslut 2026-09-29).
- Premiumprofilen läser registret vid varje besök, så produktområden, applikationer, branscher, kundstorlek, omsättning, kontakter, referenser, kompetenser, leverans och förvaltning uppdateras direkt för besökare.
- Den version sökmotorer läser uppdateras vid nästa publicering av sajten.
- Rubrik, ingress och punkter i inledningen uppdateras inte automatiskt (se Övrigt).

## Per partner

Gemensamt för alla: strukturerade uppgifter direkt ur registret; rubrik, ingress, tre punkter, bilder och färger är d365.se:s redaktionella presentation; frågor och "när partnern kan vara relevant" är d365.se:s bedömning.

| Partner | Senaste inskick från partnern | AI-sammanställd styrketext | Särskiljande punkter i registret | Publika källor i presentationen | Avvikelse |
| --- | --- | --- | --- | --- | --- |
| Fellowmind | 2026-06-10 | Ja | d365.se | "Europeisk Microsoft-partner" | Nej |
| 4PS | 2026-11-05 | Ja | Partnern | Ägarförhållande (Hilti) i frågor och svar | Nej |
| Bisqo | Ingen kopplad | Ja | d365.se | FastTrack och Elevate med källänk | Ja, punkt 2 |
| B3 Elevate | 2026-06-10 | Ja | d365.se | Nej | Nej |
| adbriq | 2026-09-29 | Ja | Partnern | Nej | Nej |
| Columbus | 2026-11-26 | Nej | Partnern | Nej | Ja, punkt 2 |
| Vivicta | Ingen kopplad | Ja | d365.se | Nej | Ja, punkt 2 |
| CRMK | 2026-08-20 | Nej | d365.se | Nej | Nej |
| Dizparc | 2026-12-04 | Nej | Partnern | Nej | Nej |
| Implema | 2026-09-22 | Nej (produktbeskrivning AI) | Partnern | "Implema Way" | Rättad |
| InBiz | Ingen kopplad | Ja | d365.se | "sedan 2005" | Nej |
| Modia | 2026-10-06 | Ja | Partnern | Nej | Nej |
| NAB Solutions | 2026-10-19 | Ja | Partnern | Nej | Rättad |
| Nexer | 2026-04-16 | Ja | d365.se | Nej | Nej |
| Norra Commerce Partner | 2026-10-06 | Nej | Partnern | Nej | Nej |
| Point Taken | Ingen kopplad | Nej (text saknas, delen dold) | d365.se | Nej | Nej |
| Sirocco Group | 2026-02-06 | Ja | d365.se | Nej | Nej |
| Texus | Ingen | Text saknas, delen dold | Saknas | Hela inledningen | Ja, punkt 3 |
| United Hours | Ingen | Text saknas, delen dold | Saknas | Hela inledningen | Ja, punkt 3 |
| Update Affärssystem | 2026-11-12 | Nej | Partnern | "Över 30 års erfarenhet" | Nej |

## Publiceringsläge

De 13 sista profilerna aktiverades i koden tidigare i dag, före den här principen. De visas på d365.se först när sajten publiceras. Avvikelserna ovan bör vara avgjorda före det.
