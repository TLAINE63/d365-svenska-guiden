# Aktuellt 2027, slutkontroll och publicering

Datum: 2026-12-08. Underlag: "AKTUELLT 2027 – SLUTKONTROLL OCH PUBLICERING". Publicering begärd kl. 11:44 svensk tid, sidan var ute på d365.se cirka tre minuter senare.

## 1. Mindre justeringar

- Kommande event visas som kalenderrader: datumruta, typ, eventdatum, status, rubrik, arrangör och länk till arrangören. Ett ensamt event tar en rad i stället för ett helt kort med bild. Fler än tre event läggs i två kolumner på dator.
- Månadsbrevet visas med startsidans kompakta uppställning (rubrik till vänster, fälten på en rad). Formuläret och prenumerationsfunktionen är desamma.
- Övriga sektioner och filter är oförändrade. "Fortsätt er utvärdering" är inte ändrad.

## 2. Slutkontroll före publicering

| Kontroll | Resultat |
|---|---|
| Aktuellt-menyn på dator | Sex val med rätt adresser. Öppnas med Enter, piltangenter flyttar fokus, Escape stänger och fokus går tillbaka till menyknappen |
| Aktuellt-menyn på mobil | Samma sex val, samma adresser, under Aktuellt i mobilmenyn |
| Tangentbord | Filtren nås i ordning med Tab (innehållstyp, produktområde, partner, sökning) och har synlig fokusram |
| Kontrast | Uppmätt på all synlig text i sidans innehåll, i läget Alla och i läget Event, samt i den öppna menyn: inget under 4,5:1 (3:1 för stor text) |
| De två fallerande regeltesterna | 2 370 av 2 372 tester godkända. De två som faller är desamma som tidigare och rör inte Aktuellt: menylänken till `/systemkollen/` lades in 2026-12-03 och branschbilderna för Konsulttjänster 2026-12-07, båda före arbetet med Aktuellt 2027 |
| Förhandsvisningsspärrar | Listan över isolerade förhandsvisningar är tom. `/aktuellt/` har ingen spärr mot mätning eller formulär och inget förhandsvisningsmeddelande. Ett regeltest bevakar detta |
| Byggd sida | 824 av 824 sidor förrenderade. `/aktuellt/` levereras med titel, canonical, utan robots-spärr och med 15 kort redan i sidan, så sökmotorer ser innehållet utan JavaScript |
| Återställning | Den tidigare översikten (`Aktuellt.tsx`) ligger kvar orörd, och dess fem regeltester är godkända. Återställning är ett byte av sida på två ställen (ruttlistan och förrenderingen) följt av en publicering. Återställningen är inte provkörd som en egen publicering |
| Säkerhetsgenomgång | Inga kritiska fynd, åtta varningar som fanns sedan tidigare. Genomgången är inte omkörd på den allra senaste versionen |

## 3. Redaktionell datakvalitet

Ingenting är ändrat. Följande ligger kvar som separata punkter och väntar på eget godkännande:

1. Granskning av produkttaggarna för d365.se INSIDE (två avsnitt, AI-föreslagna taggar).
2. Saknade eventdatum (13 inlägg, lista i `event-utan-eventdatum.csv`).
3. Betydelsen av markeringen Utvald (förvald i formuläret, används inte av någon publik sida).
4. Kvalitetssäkring av innehållstyper, rubriker och artikelbilder. Exempel från flödet: rubriker som är hashtaggar ("#nabsolutions #nab25conf"), och inlägg av typen event som är återblickar.

Event utan verifierat datum visas inte som kommande: kontrollerat på d365.se, se avsnitt 5.

## 4. Publicering

- `/aktuellt/` visar Aktuellt 2027.
- Den gemensamma Aktuellt-menyn är oförändrad.
- Alla befintliga adresser för artiklar, partnernyheter, d365.se INSIDE och event är kvar.
- Förhandsvisningsmeddelandet är borttaget. `/forhandsvisning/aktuellt/` leder till `/aktuellt/`.
- Med samma publicering följde också mätspärrens rättning från föregående etapp.

## 5. Produktionskontroll på d365.se

Mätanropen i kontrollen fångades upp i webbläsaren innan de nådde statistiken, så kontrollen har inte skapat några besök, signaler, prenumerationer eller förfrågningar.

| Kontroll | Resultat |
|---|---|
| Status | `/aktuellt/`, `/partnernytt/`, `/d365-inside/`, `/events/`, en partnernyhet och en analys: 200 |
| Indexering | `/aktuellt/` har ingen robots-spärr. Filterlägen får `noindex, follow` när sidan körs i webbläsaren |
| Canonical | `https://d365.se/aktuellt/`, även i filterlägen |
| Metadata | Titel "Aktuellt inom Dynamics 365 – d365.se", beskrivning enligt ingressen, delningstitel och delningsadress rätt, granskningsdatum 2026-12-08 |
| Sitemap | `/aktuellt/` finns en gång. Inga förhandsvisningsadresser och inga filteradresser i någon delsitemap |
| Dynamiskt innehåll | 16 kort i första vyn, I fokus visas, 15 kort finns redan i levererad sida |
| Filter | Nyheter och analyser 22, Partnernytt 55, Kundcase 10, d365.se INSIDE 2, Event 21. Varje filter visar bara sin typ. Business Central 43, Business Central plus Columbus 1, sökning "Copilot" 10. I fokus döljs för INSIDE och Event |
| Avsändare | 0 kort utan avsändare |
| Eventdatum | Kommande-sektionen visar ett event (2026-12-08, Idag). Under filtret Event: 7 inlägg med eventdatum, alla märkta Genomfört, och 13 utan eventdatum som bara visar publiceringsdatum och ingen status. Inget inlägg utan datum visas som kommande |
| Dator och mobil | 1280 och 390 px: ingen horisontell rullning, inga körfel |
| Sajtens egna mätpunkter | Sidvisning (track-visitor) och funnelhändelse (track-funnel-event) skickas på `/aktuellt/` och igen efter klick vidare till en partnernyhet |
| Google Analytics | Googles mätskript begärs på `/aktuellt/` |
| PostHog | Startar efter Godkänn i samtyckesrutan, inte före |
| Snitcher | Startar efter Godkänn i samtyckesrutan, inte före |
| Buyer Intelligence och CRM | Ingen kod i dessa flöden är ändrad. Den enda skillnaden mot föregående publicerade version är villkoret "är detta en förhandsvisning", som nu aldrig är sant eftersom ingen förhandsvisning är aktiv. Inga signaler har skickats i kontrollen, så själva mottagandet i CRM är inte provat |
| Månadsbrevet | Formuläret finns en gång med tre fält. Tomt formulär stoppas och inget skickas. Prenumerationsfunktionen svarar på förfrågan. Ingen prenumeration har skapats, så bekräftelsemejlet är inte provat |

## 6. Avvikelser

1. `/forhandsvisning/aktuellt/` svarar med status 200 och skickar besökaren vidare i webbläsaren, inte med en serveromdirigering. Adressen finns inte i någon sitemap och har ingen länk.
2. Titeln i webbläsarfliken kortas av sajtens gemensamma titelregel till "Aktuellt inom Dynamics 365 – d365.se", som på den tidigare versionen.
3. Kalenderradernas länktext "Till arrangören" döljs på mobil för att spara plats. Hela raden är klickbar.

## 7. Kvarvarande risker

- Kontrollen gjordes med mätanropen uppfångade. Att besöken faktiskt landar i Google Analytics, PostHog och Snitcher syns först i respektive tjänst.
- Korten i den levererade sidan är de som fanns vid publiceringen. Besökare ser alltid aktuellt innehåll, men sökmotorer ser nytt innehåll först efter nästa publicering.
- Inte kontrollerat: fysisk mobil och skärmläsare.
- De två äldre testfelen (`/systemkollen/` och bilder för Konsulttjänster) finns kvar.

## 8. Återställning

Ingen återställning behövdes. Om ett blockerande fel upptäcks: byt tillbaka till `Aktuellt.tsx` på de två ställen där `/aktuellt` anges (`src/App.tsx` och `src/entry-server.tsx`) och publicera.
