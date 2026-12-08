# ISV Presence 2027, kommersiell färdigställning (2026-12-08)

## Genomfört
- Säkerhet: underlagsformuläret (/underlag/) mejlar inte längre inskickad text till den angivna adressen. Besökaren får en fast bekräftelse, hela underlaget går bara till d365.se. Testat med märkt testärende, testraderna borttagna.
- Företagsprofil: /isv/leverantor/<kortnamn>/ för leverantörer med aktiv ISV Presence (i dag 4PS, Truvio, XMReality). Namn, beskrivning, produktportfölj, områden, branscher, kontakt; kundcase och demonstrationer visas när produkterna har sådana. Logotyp, webblänk och kontakt kräver dessutom verifierad leverantör. Länkas från produktsidan, förrenderas och finns i sajtkartan.
- Erbjudandet: exempel på företagsprofilen visas under produktexemplet, märkt som exempel.
- Mejlmall: ny prisrad, raden om december (bara före 2027-01-01) och ny signatur utan årtal.
- Kampanjvy: "Redo för utskick" per leverantör med vad som återstår, filter, logotypstatus, markering "Har avböjt fler mejl", inklistring av kontaktlista, nya kolumner i CSV.
- Beställning: märkt testbeställning via erbjudandelänk gav registrerad order, 3 500 kr, villkor med decemberregeln. Raden är borttagen.
- Logotyper: underlag med förslag från leverantörernas egna webbplatser i Files (isv-logotypunderlag-2026-12-08.csv). Inget är publicerat.

## Läge i registret
- 100 leverantörer att bearbeta, 0 redo för utskick (ingen har e-postadress), 0 med godkänd logotyp.
- Logotypunderlaget: 48 av 103 har registrerad webbplats; 16 troliga logotyper, 25 osäkra fynd, 62 utan fynd (55 saknar webbplats i registret).

## Inte kontrollerat
- Kampanjvyn som inloggad redaktör i webbläsaren.
- Inklistring av mejlet i Outlook och Gmail.
- Att aviseringen om testbeställningen kom fram till Thomas.
- Redaktionellt godkännande och aktivering av en ny leverantör.
- Beslutsunderlagets PDF har inte granskats visuellt i denna omgång.

## Att känna till
- Beställaren får ingen bekräftelse per mejl, bara på skärmen.
- "Synlighet i relevanta bransch- och produktsammanhang": ordningen är neutral, ISV Presence ger ingen extra placering, bara rikare presentation där produkten redan visas.
- "Direkta kontaktvägar": visas först när leverantören eller produkten också är verifierad.

# Slutlig kommersiell färdigställning (2026-12-08, omgång 2)

Underlag: Thomas instruktion "Slutlig kommersiell färdigställning", delarna A till H. Ingen redesign, inga ändrade priser, villkor, rankning eller matchning. Inget kampanjmejl skickas av sajten.

## A. Företagsprofiler
- /isv/leverantor/4ps/, /isv/leverantor/truvio/ och /isv/leverantor/xmreality/ finns för de tre leverantörer som har ISV Presence. De öppnas på dator och mobil utan rad utanför skärmen.
- Erbjudandesidan har avsnittet "ISV Presence i praktiken" med länkar till de leverantörer som har ISV Presence i dag. Listan läses ur registret, så en ny betalande leverantör kommer med av sig själv och den egna leverantören visas aldrig som exempel för sig själv.
- Bara namn i text. Ingen av de tre har en godkänd logotyp i registret, så inga logotyper används. Sidan påstår inte att de rekommenderar tjänsten.

## B. Orderbekräftelse
- Beställaren av ISV Presence får en orderbekräftelse per mejl direkt efter beställningen: företag, orderreferens, erbjudande, produkter som ingår, extra produkter, totalpris exkl. moms, pris från år två, avtalsperiod, fakturering och nästa steg.
- Bekräftelsen har fast innehåll. Företags- och produktnamn läses ur registret via erbjudandelänken, aldrig ur det beställaren skrivit. En beställning utan erbjudandelänk (ISV-programsidan) får raden "Enligt er beställning" i stället för företagsnamn. Pris och period räknas på servern ur beställningens val.
- Samma beställning ger aldrig två bekräftelser. Svar går till Thomas.
- Thomas får som förut en avisering, nu med raden Första avtalsåret.

## C. Verifiering och aktivering
Tre saker hålls isär:

| | Vad det är | Vem sätter det |
| --- | --- | --- |
| Kommersiell status | ISV Presence, betald prenumeration | Redaktionen, i ISV-registret, efter kontrollerad beställning |
| Verifiering | Kontroll av företagets identitet och uppgifter (grundkontroll, ingår i ISV Presence enligt villkoren) | Redaktionen, i ISV-registret |
| Relevans | Hur väl produkten svarar mot ett behov | Katalogens neutrala ordning, påverkas aldrig av betalning |

Flödet från order till publicering:
1. Beställning via erbjudandet. Raden i kampanjvyn får steget Beställning mottagen.
2. Orderbekräftelse till beställaren (automatisk) och avisering till Thomas.
3. Redaktionell kontroll i kampanjvyn, rutan Orderhantering: Företaget kontrollerat och Kontaktuppgifter kontrollerade bockas av med datum.
4. Aktivering i ISV-registret: leverantören sätts som verifierad och ISV Presence slås på för leverantören och de produkter som ingår.
5. Leverantören kompletterar bilder, produktfakta och kundcase via sin profileringslänk.
6. Presentationen är publik. Kampanjvyn visar ISV Presence aktiverat.

Kontaktvägar, logotyp och webblänk visas publikt först när leverantören både är verifierad och har ISV Presence. Kontrollen i steg 3 är den grundkontroll som villkoren beskriver; den är avsiktligt lätt. Varken beställning, betalning eller bockarna i kampanjvyn sätter verifiering av sig själva: det gör redaktionen i steg 4.

## D. Logotyper och företagsuppgifter
- Kampanjvyn, Ändra uppgifter per leverantör: kontaktperson, befattning, e-post, LinkedIn, officiell webbplats, länk till logotypförslag, logotypens källa och granskningsstatus (saknas, förslag att granska, godkänd av leverantören, avböjd).
- Uppgifterna är interna. En logotyp blir publik först när den laddas upp i ISV-registret efter leverantörens godkännande. Där logotyp saknas visas företagsnamnet i text som förut.
- Inget importeras automatiskt. Inklistring av kontaktlista från CRM finns kvar och skriver aldrig över en befintlig kontakt.
- CSV-exporten har fått kolumnerna Webbplats, Logotypkälla, Befattning och LinkedIn.

## E. Trovärdighet och statistik
- Erbjudandesidan har avsnittet "Vilka ni når på d365.se": unika besökare, sidvisningar och identifierade besökande företag de senaste 90 dagarna, antal tilläggslösningar, ISV-leverantörer, branscher och Dynamics 365-partners, samt besökarnas produktintressen i procent.
- Samma öppna källor som /partnerstatistik (marknadspulsen och produktintresset) och katalogens egna antal. Inga nya mätningar.
- Mätperioden står utskriven och "Så räknar vi" förklarar varje siffra, även att partners och redaktionens egna besök räknas och att de flesta besök inte kan kopplas till ett företag.
- Inga uppskattningar per leverantör och inget löfte om visningar, besök eller förfrågningar.
- Värden vid kontrollen 2026-12-08 (perioden 2026-09-09 till 2026-12-08): 1 283 unika besökare, 6 655 sidvisningar, 304 identifierade företag, 221 tilläggslösningar, 103 ISV-leverantörer, 21 branscher, 84 partners.

Marknadsförda förmåner i mejlet, kontrollerade mot vad som finns:

| Förmån | Finns | Anmärkning |
| --- | --- | --- |
| Individuellt designad företagsprofil | Ja | /isv/leverantor/<kortnamn>/ |
| Upp till tre fördjupade produktprofiler | Ja | Fler mot tillägg |
| Synlighet i relevanta bransch- och produktsammanhang | Ja | Samma neutrala ordning som alla, rikare presentation där produkten visas |
| Produktbilder, demonstrationer och kundcase | Ja | Visas när leverantören lagt in material |
| Direkta kontaktvägar | Ja | Efter kontroll och aktivering, se C |

## F. Kampanjmätning
Provat med en märkt testbeställning via en riktig erbjudandelänk. Alla steg registrerades på erbjudandet: besökt (med räknare), beslutsunderlag nedladdat, beställning påbörjad, beställning mottagen (kopplad till ordern) och orderbekräftelse skickad. Utskickat markeras av redaktionen och Aktiverat läses ur registret. Under besöket gjordes inga anrop till ordinarie besöksmätning eller köparsignaler. Testraden och kampanjstegen är nollställda.

## G. Slutkontroll

| Kontroll | Resultat |
| --- | --- |
| Erbjudandesidan, dator och mobil | Godkänd, aktuell 90-dagarsperiod visas, ingen rad utanför skärmen |
| Testbeställning hela vägen | Godkänd: order sparad, 3 500 kr, bekräftelse och avisering skickade enligt mejlloggen |
| Beslutsunderlagets PDF | Granskad som bild, åtta sidor, enhetlig form, rätt pris och period |
| Företagsprofiler, dator och mobil | Godkända för alla tre |
| Kampanjvyns nya åtgärder utan behörighet | Avvisas |
| Säkerhetsfyndet om underlagsformuläret | Åtgärdat och stängt i föregående omgång |
| Kampanjvyn som inloggad redaktör | Inte kontrollerad, kräver Thomas inloggning |
| Mejlet inklistrat i Outlook | Inte kontrollerat, kan bara göras i Thomas Outlook |
| Orderbekräftelsens utseende i en mejlklient | Inte kontrollerat, testmejlet ligger i Thomas inkorg |
| Aktivering av en ny leverantör i ISV-registret | Inte provad med verklig leverantör |

Kvarvarande säkerhetsanmärkningar: inga kritiska. Nio varningar, ingen av dem gäller ISV Presence och ingen hindrar lansering:
- Exportnyckeln räcker för att ändra poängregler, aktivera sidstadier och läsa adminstatistik (tre varningar, samma orsak).
- Besöksmätningen kan påverkas av den som skickar egna anrop: dölja besök från rapporter, ändra andras besöksrader, felmärka köparaktivitet, skapa falska blockerade kontaktförsök (fyra varningar).
- Någon kan spärra en annan persons underlagsbegäran genom att förbruka dygnsgränsen för adressen.
- Produktfakta för ISV-produkter kan läsas öppet via en funktion som även lämnar preliminära analysuppgifter.
