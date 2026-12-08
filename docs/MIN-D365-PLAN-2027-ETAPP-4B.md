# Min D365-plan 2027, Etapp 4B

Datum: 2026-12-08. Ordinarie adress: /underlag/. Grund: Etapp 4A (docs/MIN-D365-PLAN-2027-ETAPP-4A.md).

## Vad som är infört
- Den progressiva arbetsytan från 4A visas nu på /underlag/ med besökarens verkliga plan. Inga exempeldata.
- Fem delar: Översikt, Min verksamhet, Initiativ, Sparat, Underlag. Delar utan innehåll visas inte som flik men nås från översikten, så det finns ingen återvändsgränd.
- Min verksamhet återanvänder de befintliga frågorna, svaren, lösningsbilden och frågelistan. Nuvarande system har en sanningskälla; nöjdhet och avsikt är skilda fält för system och partner.
- Initiativ kan skapas med enbart ett namn. Fältet "Vilket behov vill ni lösa?" är frivilligt (högst 600 tecken).
- Behovsguidens resultat, kravspecifikationer och kalkyler sparas först när besökaren klickar på Spara i Min plan. Varje sparning är en egen version. Guidens förslag blir aldrig ett valt alternativ.
- Siffran vid Min plan i menyn visar unika sparade produkter, tillägg och partners. Samma produkt i två initiativ räknas en gång. Vid noll visas ingen siffra.
- Sparbekräftelsen visas på sidan där man sparar, utan popup, sidbyte, kontaktkrav eller konto. Konto erbjuds diskret längst ned först när planen har innehåll.
- Rådgivning använder det befintliga formuläret. Initiativet frågan gäller är förvalt, andra initiativ väljs aktivt, och behovstexten har en egen ruta som är avmarkerad från början.
- Utskriften innehåller hela planen oavsett vilken del som är öppen.

## Integritet
- Behovstexten ligger bara i planen (webbläsaren och, för inloggade, kontot). Den skickas inte till statistik, analys eller CRM.
- Synkning, kontoseparation, migrering av äldre uppgifter, radering och konflikthantering är oförändrade i sin logik; modellen har bara fått fältet need och underlagstyper.

## Kontroller 2026-12-08
- Genomklickning i webbläsare, dator 1280 px och mobil 390 px: tom plan, spara från produktsida, initiativ med och utan behov, flytt av alternativ, rådgivning (behovet lämnar inte sidan utan eget val), unik räknare, underlag per typ, utskrift (2 sidor, alla initiativ och alla uppgifter), tangentbord, neutral migrering, Behovsguiden, kalkyl, rensning.
- Två inloggade webbläsare med samma testkonto: initiativ, behov och underlag synkas åt båda håll; borttaget kommer inte tillbaka. Testraden raderades.
- Förhandsvisningen från 4A fungerar oförändrat med samma arbetsyta.
- Automatiska tester: 2 479 av 2 481. De två som faller är äldre och rör inte Min plan (branschbilder per partner och ett tidigare känt test).

## Inte kontrollerat
Safari, fysisk mobil, skärmläsare, utskrift i Safari och Firefox.

## Återställning
Sätt PLAN_WORKSPACE_2027_LIVE till false i src/lib/plan2027/rollout.ts. Då visas den tidigare sidan (UnderlagEtapp3). Sparade planer påverkas inte.

## Slutkontroll och projektavslut 2026-12-08

Etapp 4B är funktionellt godkänd av Thomas, genomförd och publicerad på d365.se (/underlag/).

### A. Säkerhet
Snabbkontrollen av databasen: inga anmärkningar. Den fördjupade kodgenomgången är klar (2026-12-08, på den publicerade versionen): 14 varningar, ingen kritisk, ingen i Min plan, kontosynkningen, de sparade underlagen eller rådgivningsformuläret. Etapp 4B stängs därmed.

Nya varningar i den här genomgången (5, ingen rör Min plan, dokumenteras för separat prioritering):
1. En redaktör kan ladda upp en fil som inte är en bild som ISV-logotyp; bara den angivna filtypen kontrolleras, inte innehållet.
2. Den som har en profileringslänk kan på samma sätt ladda upp en fil som inte är en bild som logotyp eller foto.
3. Besöksmätningen: vem som helst kan märka ett besök som internt, vilket kan snedvrida statistiken.
4. Köparhändelserna: samma sak, en händelse kan märkas som intern utifrån.
5. En administratör som fått sin roll borttagen kan ändra partnerpositionering tills den gamla inloggningen gått ut.

Egen granskning av ändringarna från Etapp 3 och 4B:
- Åtkomst till kontosparade planer: tabellen har åtkomstregler för läsning, skrivning, ändring och radering som alla kräver att raden tillhör den inloggade. Provat mot databasen: ett inloggat konto får bara tillbaka sin egen rad, en oinloggad får ingen rad, och försök att skriva en rad åt ett annat konto avvisas (403 inloggad, 401 oinloggad).
- Kontosynkning och kontoseparation: logiken är oförändrad sedan slutkontrollen av Etapp 3 (filen för kontosynkning är inte ändrad i 4B). Modellen har bara fått fältet för behov och underlagstyper.
- Radering: ett borttaget underlag var borta på kontot och kom inte tillbaka när en ny, tom webbläsare loggade in och synkade.
- Fritext (behov): finns bara i planen och i kontots egen rad. I rådgivningsformuläret är den en egen ruta som är avmarkerad från början, även för initiativet frågan gäller.
- Sparade kravspecifikationer, kalkyler och Behovsguidens resultat: ligger i samma plan och samma kontorad, med samma åtkomstregler.
- Formulärmetadata och mätning: under provet stoppades och lästes alla utgående anrop. Inget innehöll behovstexten, initiativets namn eller kalkylens värden. Mäthändelserna från planen innehåller bara antal.
- Ingen ny mätning, rankning, matchning eller CRM-koppling har införts.

Sedan tidigare kända anmärkningar (9 varningar, ingen kritisk, ingen rör Min plan): exportnyckeln kan ändra poängsättning, aktivera stadieregler och läsa adminstatistik; besök kan döljas från personalrapporter; köparaktivitet kan märkas fel; falska blockerade kontakthändelser; andra besökares mätdata kan ändras; en annans underlagsbegäran kan blockeras; intern produktanalys är läsbar. Databasens egen kontroll visar dessutom äldre påpekanden om vyer och funktioner som inte ändrats i Etapp 3 eller 4B. Dessa prioriteras separat.

### B. Kvarvarande manuella kontroller
Genomfört i testmiljön (motorer, inte de riktiga programmen):
- Firefox 148, datorbredd: spara från produktsida, siffran i menyn, plan från Etapp 3, alla fem delar, utskriftsläget med hela planen.
- WebKit 26.4 (Safaris motor), datorbredd och iPhone 13-storlek: samma kontroller, inklusive siffran i mobilmenyn.

Inte genomfört och därför inte godkänt:
- Safari på Mac.
- Fysisk iPhone.
- Skärmläsare (VoiceOver, NVDA).
- Verklig utskrift och Spara som PDF i Safari och Firefox. Bara utskriftsläget är kontrollerat där; den faktiska PDF-filen är bara framställd i Chromium.

### C. Produktionskontroll (d365.se)
- Ordinarie Min plan visar en sparad plan med tre initiativ, fem alternativ och fyra underlag, på dator och i mobilbredd.
- Siffran vid Min plan fungerar i datormenyn och mobilmenyn.
- En plan sparad i Etapp 3:s format visas och ligger kvar oförändrad i webbläsaren.
- Sparade underlag, initiativ och behov finns kvar efter ny inloggning i en tom webbläsare. Provat med testkonto mot samma databas som produktion, i utvecklingsmiljön, eftersom testinloggningen bara fungerar där.
- Partner Design System är fortsatt isolerat: delarna används bara av förhandsvisningen, som är märkt noindex.
- Under produktionsprovet stoppades alla skrivande anrop, så provet skapade ingen statistik och inga ärenden.
- Testdata: testkontonas sparade planer är raderade. Inga testärenden skapades.

### Etapp 4C (registrerad, inte beställd)
Professionellt formgiven PDF av hela planen eller ett valt initiativ med tillhörande produkter, partners och underlag, samt förbättrad delning. Ingen ny PDF-generator byggs nu; webbläsarens utskrift gäller tills vidare.

### Nästa utvecklingsområde
Partner Design System och en gemensam partneridentitet för d365.se och businesscentral.se. Det är ett separat projekt.

## Inte påbörjat
Etapp 5. Partner Design System och Partner Insight är fortsatt åtskilda från Min plan.
