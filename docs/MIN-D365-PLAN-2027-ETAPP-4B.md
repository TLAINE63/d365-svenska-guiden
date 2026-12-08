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

## Inte påbörjat
Etapp 5. Partner Design System och Partner Insight är fortsatt åtskilda från Min plan.
