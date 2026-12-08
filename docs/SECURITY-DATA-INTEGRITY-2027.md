# Security & Data Integrity 2027

Datum: 2026-12-08. Underlag: den fördjupade säkerhetsgenomgången efter Min D365-plan Etapp 4B (14 varningar, ingen kritisk) och Thomas instruktion samma dag.

## Sammanfattning

| Nr | Anmärkning | Prio | Status |
|---|---|---|---|
| 1 | Exportnyckeln kan ändra poängsättning | P1 | Åtgärdad, provad skarpt |
| 2 | Exportnyckeln kan aktivera stadieregler | P1 | Åtgärdad, provad skarpt |
| 3 | Exportnyckeln ger åtkomst till adminstatistik | P1 | Åtgärdad, provad skarpt |
| 4 | Andra besökares mätdata kan ändras | P1 | Åtgärdad, provad skarpt |
| 5 | Administratör med återkallad roll kan ändra positionering | P1 | Åtgärdad; provad skarpt med redaktörsroll, adminrollen med automatiskt test |
| 6 | Otillåtna filtyper via profileringslänk | P1 | Åtgärdad; automatiskt test, inte provad skarpt med en verklig länk |
| 7 | Otillåtna filtyper via Redaktionen | P1 | Åtgärdad, provad skarpt |
| 8 | Besök kan märkas som interna | P2 | Åtgärdad, provad skarpt |
| 9 | Köparhändelser kan märkas som interna | P2 | Åtgärdad, provad skarpt |
| 10 | Besök kan döljas från personalrapporter | P2 | Åtgärdad, provad skarpt (samma åtgärd som 8) |
| 11 | Köparaktivitet kan märkas fel | P2 | Åtgärdad, provad skarpt (samma åtgärd som 9) |
| 12 | Falska blockerade partnerkontakthändelser | P2 | Riskhantering införd och provad; kvarvarande begränsning, se nedan |
| 13 | En annans begäran om underlag kan blockeras | P2 | Åtgärdad, provad skarpt |
| 14 | Intern produktanalys är läsbar | P2 | Fastställd; väntar på Thomas beslut |

## Del A. Exportnyckel och administration (1 till 3)

Faktisk risk: funktionen för stadieregler godtog exportnyckeln för hela vyn, alltså även för att spara poäng, aktivera regler, lägga till interna adresser och läsa adminstatistik. I praktiken var risken lägre än varningen angav: exportfunktionerna kräver en nyckel på minst 32 tecken, och den nyckel som finns i dag är kortare. Den har därför inte godtagits av dessa funktioner.

Åtgärd: hela funktionen för stadieregler kräver nu inloggad administratör. Exportnyckeln räcker inte för någon del av den.

Inventering av funktioner som godtar exportnyckeln (alla enbart läsande): export-demand-events, export-demand-leads, export-articles, export-consent-stats, export-filter-stats, export-isv-products, export-isv-stats, export-journey-stats, export-partner-stats, export-search-stats, export-stage-stats, export-traffic-stats, export-vaam-events, classify-pages (räknar ut stadium för inskickade adresser, sparar inget), buyer-contacts (läsning) och läsning av månadsbrevslistan. export-partner-segments har en egen nyckel.

Prov: sex anrop mot stadieregler med exportnyckel, utan nyckel och med påhittad inloggning gav alla nekat. Ett automatiskt test visar att exportnyckeln aldrig räknas som administratör och att exporternas nyckelkontroll är oförändrad.

Att redovisa före aktivering, ingen åtgärd gjord: den nuvarande exportnyckeln är kortare än exporternas krav på 32 tecken, så export med nyckel nekas (så var det även före denna etapp; koden för det är oförändrad). Export via inloggad admin på /admin/exporter berörs inte. Om CRM ska hämta filer med nyckel behöver en ny, längre nyckel läggas in och samordnas med CRM. Ingen rotation är gjord.

## Del B. Återkallad behörighet (5)

Faktisk risk: en inloggning gäller i åtta timmar. Femtio administrativa funktioner kontrollerade bara inloggningens signatur och slutdatum, inte om rollen fanns kvar.

Åtgärd: alla dessa funktioner kontrollerar nu rollen mot rolltabellen vid varje anrop, även funktionen för partnerpositionering. Samma kontroll finns i de delade hjälpfunktionerna för export och redaktion. manage-partners hade redan en egen kontroll och är oförändrad.

Prov: ett tillfälligt testkonto fick redaktörsroll och en redaktörsinloggning. ISV-katalogen svarade godkänt. Rollen togs bort, och samma inloggning nekades därefter i sju funktioner (intern markering, ISV-katalog, artiklar, partnerlista, positionering, Aktuellt, månadsbrevslista). Adminrollen kunde inte provas skarpt (kräver ägarens lösenord); den täcks av automatiska tester av samma kontroll. Befintliga redaktörers och administratörers behörigheter är oförändrade.

## Del C. Filuppladdning (6 och 7)

Faktisk risk: bara den uppgivna filtypen kontrollerades. Inga felaktiga filer finns lagrade: lagringen innehåller inga uppladdningar alls från ISV-logotyper eller ISV-profileringslänkar, och alla övriga bilder har bildtyp.

Åtgärd: en gemensam kontroll läser filens faktiska innehåll, kräver att bilden är hel, att innehållet stämmer med uppgiven typ och att storleken ligger inom gränsen. Lagrad filtyp tas från innehållet.

| Uppladdning | Tillåtna format | Största storlek |
|---|---|---|
| ISV-logotyp i Redaktionen | PNG, JPEG, WebP | 1 MB |
| ISV-profileringslänk, logotyp | PNG, JPEG, WebP, SVG | 2 MB |
| ISV-profileringslänk, foto | PNG, JPEG, WebP | 2 MB |
| Partnerns profileringslänk, logotyp och foto | PNG, JPEG, WebP, SVG | 5 MB |
| Artikelbilder i Redaktionen | PNG, JPEG, WebP, GIF | 8 MB |
| Partnernytt-bilder | PNG, JPEG, WebP, GIF | 5 MB |

SVG godtas bara som ren vektorbild: inga skript, händelser, inbäddad HTML, externa länkar eller externa referenser. ISV-logotyper i Redaktionen kan bara laddas upp till en leverantör eller produkt som finns. Rasterbilder kodas inte om (ingen bildmigrering). Befintliga bilder är orörda.

Prov i Redaktionen med redaktörsinloggning: HTML uppgiven som PNG nekad, PNG uppgiven som JPEG nekad, avklippt PNG nekad, SVG nekad, utan inloggning nekad, giltig PNG godkänd av kontrollen (till en påhittad leverantör, så inget lagrades). Artikelbild med HTML nekad. Tolv automatiska testfall täcker kontrollen, även SVG. Inte provat skarpt: uppladdning via en verklig profileringslänk och en lyckad lagring av en ny logotyp.

## Del D. Besöksmätning (4, 8 till 12)

Faktisk risk: webbläsaren skickade själv uppgiften "intern". Vem som helst kunde alltså märka egna besök och köparhändelser som interna, och därmed även märka om tidigare besök i samma session.

Åtgärd: intern märkning kräver nu ett signerat bevis som bara lämnas ut till en inloggad admin eller redaktör med aktuell roll. Webbläsaren sparar beviset i 365 dagar som tidigare. Ett eget värde från besökaren ger ingen märkning. Admins lista över interna adresser fungerar som förut. Stadier, poäng, matchning och mätvärdenas betydelse är oförändrade.

Prov (testrader, borttagna efteråt): besök med påhittade värden blev inte interna (tre varianter); ett försök att märka om ett tidigare besök i samma session misslyckades; med äkta bevis blev besöket och det tidigare besöket i samma session interna; köparhändelse med påhittat värde blev inte intern, med äkta bevis intern.

Följd att känna till: en webbläsare som märktes som intern före ändringen räknas som vanlig besökare tills någon loggar in i Admin eller Redaktionen i den webbläsaren igen.

Blockerade kontaktförsök (12): händelsen är avsiktligt anonym och kan inte knytas till en person. Riskhantering: bara anrop från sajtens egna sidor i en vanlig webbläsare räknas, högst en händelse per avsändare, partner och timme och högst tio per minut. Prov: ett anrop utan sajtens adress gav ingen rad, tre anrop i rad från sajten gav en rad. Kvarvarande begränsning: den som byter nätverksadress för varje anrop kan fortfarande skapa falska händelser. Siffran bör därför läsas som en indikation och inte användas som underlag i Partner Insight utan den reservationen. Tabellen var tom före provet.

## Del E. Underlagsförfrågningar (13)

Faktisk risk: efter tre skick från en e-postadress på tio minuter kastades nästa skick tyst. Den som kände till en adress kunde alltså stänga ute dess ägare.

Åtgärd: spärren gäller avsändaren (högst fem skick per nätverksadress på tio minuter), inte adressen. Ett skick kastas aldrig bara på grund av adressen: från det fjärde skicket sparas underlaget och når d365.se, märkt som upprepat, men adressen får ingen ny bekräftelse. Vid ett uppenbart massutskick (40 skick på tio minuter totalt) får besökaren ett tydligt besked om att försöka igen. Inget konto krävs.

Prov: fyra testärenden i rad från samma adress togs alla emot och sparades (tidigare hade det fjärde försvunnit). Raderna och deras signaler är borttagna.

## Del F. Intern produktanalys (14)

Fastställt: utan inloggning går fyra uppgifter per publicerad tilläggsprodukt att läsa: teknisk modell, målgrupp, pris och länder med stark tillgänglighet. Det är samma uppgifter som visas på produktsidorna. Inte åtkomligt: säkerhetsgrad, källor, namngivna partner, lokal kompetens, matchningsgrad, andra affärssystem och övrig analys.

Av 219 analyserade produkter har cirka 200 teknisk modell och målgrupp som preliminär bedömning utan källstöd; prisuppgift visas för 12. Att dölja de preliminära uppgifterna skulle ta bort rader från många produktsidor, vilket instruktionen säger att inte ändra. Visningen är därför oförändrad tills Thomas har svarat på frågan om preliminära uppgifter ska visas.

## Historisk datakvalitet

| Område | Tekniskt möjligt | Dokumenterade försök | Bekräftat felaktiga uppgifter |
|---|---|---|---|
| Intern märkning av besök | Ja, sedan funktionen infördes 2026-12-04 | Inga. Alla 379 internmärkta besök kommer från ett enda nätverk, 23 sessioner | Inga |
| Intern märkning av köparhändelser | Ja | Inga. 23 av 27 händelser är interna, 11 sessioner | Inga |
| Poänginställningar | Nej i praktiken (nyckeln för kort) | Inga. Inställningarna har aldrig sparats, startvärdena gäller | Inga |
| Stadieregler | Nej i praktiken | Inga. 11 versioner, alla från arbetet 2026-12-03 och 2026-12-04 | Inga |
| Blockerade kontaktförsök | Ja | Inga. Tabellen var tom | Inga |
| Underlagsförfrågningar | Ja | Inga. Tabellen var tom | Inga |
| Uppladdade filer | Ja | Inga. Inga felmärkta filer i lagringen | Inga |

Före 2026-12-04 fanns ingen intern märkning; statistiken för tidigare månader påverkas alltså inte av dessa anmärkningar. Inga historiska mätdata har raderats eller ändrats, och inget behov av rensning har hittats.

Iakttagelser utanför uppdraget, inte åtgärdade: land och organisation har inte sparats för något besök de senaste fyra månaderna; en intern fil (källdokumentlista) ligger i en öppen lagringsmapp.

## Tester

- Automatiska tester: hela sviten, 2 481 av 2 483 godkända. Två äldre kända fel (interna länkar, branschbilder för Konsulttjänster) kvarstår och hör inte till denna etapp.
- Nya servertester: 12 för bildkontrollen, 1 för den interna markeringen, 1 för exportnyckeln; befintliga 9 för behörighet går igenom.
- Sajten provad i webbläsare efter ändringarna: startsidan, Min plan, Spara i Min plan och Redaktionens inloggning fungerar, och en vanlig besökares mätanrop skickas utan intern markering.
- Skarpa prov enligt ovan. Testkontot tas bort automatiskt; dess roll är borttagen.
- Testhändelser: 7 testbesök, 2 köparhändelser, 1 blockerat kontaktförsök, 4 testunderlag och 4 signaler skapades och togs bort med sina id. Fyra testmejl märkta TESTÄRENDE gick till Thomas adress.

## Återgång

Varje del är en avgränsad kodändring i en versionssatt ändring. Återgång görs genom att återställa ändringen och driftsätta de berörda funktionerna igen; inga tabeller, data eller nycklar har ändrats. Den interna markeringen kan återställas för sig (webbläsardelen och de två mätfunktionerna).

## Beslut 2026-12-08: produktanalys (varning 14)

Thomas Laine beslutade att preliminära uppgifter om teknisk modell och målgrupp fortsätter visas på tilläggsprodukternas sidor. Den publika läsningen omfattar bara teknisk modell, målgrupp, pris och länder för publicerade produkter. Källor, säkerhetsgrad, namngivna partner och övrig analys är fortsatt interna. Varningen är markerad som avsiktlig.
