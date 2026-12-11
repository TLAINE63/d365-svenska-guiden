# ISV Presence 2027: personliga erbjudanden och kampanjvy

Datum: 2026-12-08. Beslut: Thomas genomförandebeslut samma dag.

## Vad som finns

| Del | Var | Bygger på |
| --- | --- | --- |
| Personligt erbjudande | `/isv-erbjudande/<kortnamn>/` | Leverantörens rad i ISV-registret och dess publicerade produkter |
| Produktexempel i premiumdesign | samma sida | Samma produktmall som betalande ISV:er (`IsvProductPresentation`), i exempelläge |
| Beställning | samma sida | Befintlig beställningsruta och beställningsfunktion, företagsnamn förifyllt |
| Beslutsunderlag (PDF) | samma sida | Befintligt beslutsunderlag, nu med raden Första avtalsåret |
| Kampanjvy | Redaktionen, 2. Partners & ISV, ISV-kampanj | Befintliga ISV-register, ingen ny kontaktlista |
| Kampanjbild 1200 × 630 | kampanjvyn | Ritas i webbläsaren ur produktens uppgifter, enskilt eller alla i en zip |
| Mejlmall och ämnesrader A till D | kampanjvyn | Thomas godkända text 2026-12-08 |
| CSV-export | kampanjvyn | Urvalet som visas |

Ingen sida per ISV underhålls för hand. En ny leverantör med publicerad produkt får sitt erbjudande nästa gång kampanjvyn öppnas.

## Regler som gäller

- Erbjudandet märks "Exempel på er presentation med ISV Presence. Ingen publik Premiumvisning är aktiverad."
- Ett besök eller en beställning ändrar ingen publik status. Presence aktiveras som förut, efter granskning.
- Exemplet visar bara registrerade uppgifter. Tomma ytor märks (logotyp, produktbild, demofilm, kundcase, kontakt). Inga kontaktuppgifter lämnas ut via länken.
- Länken är leverantörens kortnamn (ingen nyckel sedan 2026-12-11; äldre länkar med nyckel fungerar), kan öppnas flera gånger, kan vidarebefordras, kan återkallas och ersättas, och ger ingen ändringsrätt. Sidan har noindex, finns inte i sajtkartan och länkas inte från någon annan sida.
- Katalogens ordning, matchning, CRM-exporter och köparsignaler är orörda.
- Inget mejl skickas av sajten.

## Pris och period

- 3 500 kr exkl. moms första avtalsåret, tre produkter ingår, 500 kr per ytterligare produkt och år, 5 000 kr per år från år två, de första 20 nya ISV-leverantörerna.
- Beslut 2026-12-08: beställning före 2027-01-01 ger visning direkt efter godkännande utan extra kostnad och första avtalsåret löper till och med 2027-12-31. Från 2027 löper första avtalsåret tolv månader från start. Villkorstexten har fått den meningen och villkorsversionen heter 2026-12-08.

## Mätning

Erbjudandesidorna hålls utanför ordinarie besöksstatistik, företagsidentifiering, köpresor och annonsmätning. Kampanjens egna steg sparas på erbjudandet:

1. Utskickat (markeras av redaktionen)
2. Erbjudande besökt
3. Beslutsunderlag nedladdat
4. Beställning påbörjad
5. Beställning mottagen (räknas bara när beställningen finns)
6. ISV Presence aktiverat (läses från registret)

Ingen IP-adress, kaka eller besöks-id sparas och mejlen innehåller ingen spårning. Redaktionens egna granskningar via knappen Öppna erbjudande räknas inte. Sidan säger öppet vad som mäts.

## Läget i registret 2026-12-08

- 108 leverantörer, 221 publicerade produkter.
- 103 leverantörer har minst en publicerad produkt och har fått ett erbjudande.
- 3 har redan ISV Presence (XMReality, Truvio, 4PS Construction Software AB) och visas inte i urvalet om man inte ber om det.
- 100 att bearbeta. Ingen av dem har en registrerad e-postadress. Kontakt läggs in per leverantör i kampanjvyn och sparas i det befintliga interna leverantörsregistret.
- Ingen leverantör eller produkt har en registrerad logotyp. Exemplet och kampanjbilden visar leverantörens namn i logotyprutan.
- 53 leverantörer har en webbadress. Flera pekar på en undersida eller en dokumentationssida.
- 5 leverantörer saknar publicerad produkt och en produkt (Aimplan) saknar leverantörskoppling.

## Kontroller

- Regeltester: period, pris, kampanjsteg, mejlmall, urval, export och mätspärr. Hela sviten 2 412 godkända, 2 sedan tidigare kända fel (meny-länk till /systemkollen/, sex partner mot fem bilder i Konsulttjänster).
- I webbläsaren, dator och mobil: tre erbjudanden (1, 3 och 21 produkter), produktbyte, jämförelse, nedladdat beslutsunderlag, beställningsrutan med förifyllt företag och rätt period, ogiltig länk. Ingen rad utanför skärmen, en huvudrubrik, noindex.
- Beställningen provades med servern utbytt mot ett låtsassvar, så ingen beställning eller avisering skapades. Serverns koppling av beställning till erbjudande avvisar ett beställningsnummer som inte finns.
- Kampanjens steg provades på ett erbjudande och nollställdes efteråt. Inga anrop till ordinarie mätning gjordes från sidan.
- Kampanjvyn provades med fyra verkliga leverantörer: bild, ämnesrad, mejl med klickbar bild, urval, CSV, zip, utskickat och ny kontakt.

Inte kontrollerat:

- Kampanjvyn mot servern som inloggad redaktör. Servern svarar rätt utan behörighet (avvisar), men listan är inte öppnad med en riktig inloggning.
- En verklig beställning hela vägen med avisering till Thomas.
- Hur mejlet med inklistrad bild ser ut i Outlook, Gmail och Apple Mail.
- Beslutsunderlagets sidor är inte granskade som bild efter den nya raden, bara som text.
- Safari, fysisk mobil och skärmläsare.

## Öppet

- Mejlet lovar "En individuellt designad företagsprofil". Någon egen sida per ISV-leverantör finns inte i dag; leverantören presenteras på varje produktsida. Thomas har beslutat att företagsprofilen byggs som nästa steg.
- Mejlraden "Synlighet i relevanta bransch- och produktsammanhang" gäller alla produkter i katalogen, även utan Presence, eftersom betalning aldrig påverkar ordning eller urval.
- Thomas förslag om besöksstatistik på erbjudandesidan är inte infört.
