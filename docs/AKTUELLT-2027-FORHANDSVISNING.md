# Aktuellt 2027, förhandsvisning och teknisk verifiering

Datum: 2026-12-08. Underlag: styrdokumentet "D365.SE – AKTUELLT 2027", version 2, samt Thomas två förtydliganden (I fokus följer valt filter, allt innehåll hämtas dynamiskt utan nya register).

Förhandsvisning: `/forhandsvisning/aktuellt/` (utan ö). Inget är publicerat. Den publicerade sidan `/aktuellt/` är oförändrad.

## 1. Vad som är byggt

1. Rubrik och ingress enligt styrdokumentet.
2. Innehållsfilter: Alla, Nyheter och analyser, Partnernytt, Kundcase, d365.se INSIDE, Event. Dessutom produktområde, partner och fritextsökning. Aktivt filter visas i klartext med antal träffar och knappen "Återställ filter".
3. I fokus: högst tre poster, alltid hämtade ur den lista som just nu visas.
4. Senaste publicerat: ett gemensamt flöde, nyast först.
5. Kommande event och webbinarier: bara event med datum idag eller senare. Sektionen döljs när inga finns.
6. Månadsbrevet: sidfotens befintliga anmälan följer direkt efter innehållet.
7. Befintlig sidfot.

Menyn Aktuellt har de sex valen. I förhandsvisningen leder Allt aktuellt, Nyheter och analyser, Kundcase samt Event och webbinarier till förhandsvisningens filterlägen. Partnernytt och d365.se INSIDE leder till sina egna sidor.

## 2. Inventering av befintliga källor

| Innehåll | Källa | Publicerat nu | Bild | Produkttagg | Partnerkoppling |
|---|---|---|---|---|---|
| Analyser (Aktuellt) | `knowledge_articles`, typ aktuellt | 21 | 16 av 21 | ja | nej |
| Partnernytt | `partner_news`, partner | 86, varav 10 kundcase och 21 event eller webbinarier | 85 av 86 | ja | ja |
| Microsoftnyheter | `partner_news`, källa Microsoft | 3 | 0 | ja | nej |
| d365.se INSIDE | `d365_videos` (kanal INSIDE) plus reservlistan | 2 | videobild | nej | ja, där redaktionen angett den |
| Eventkalendern | `partner_events` via manage-events | 1 kommande, 50 passerade | 19 av 51 | nej | ja |

Återanvänt utan ändring: hämtningen av analyser och partnernytt, eventkalenderns publika anrop, produktområdena från den nuvarande översikten, klickmätningen per post, månadsbrevets formulär och backend, sidans nästa steg.

Inga nya tabeller, inga nya kategorier, inget nytt prenumerationsflöde och inget som redaktionen behöver underhålla.

## 3. Regler i flödet

- Ordning: enbart publiceringsdatum. Posten bär ingen uppgift om avtal eller Premium, så det kan inte påverka ordningen.
- Dubbletter: samma källadress visas en gång. INSIDE går före artikeln om samma samtal, redaktionens analys före partnernyheten med samma källa.
- Avsändare: "Från d365.se-redaktionen", "Från partner: namn" med märkningen Partnerinnehåll, "Från Microsoft", "Arrangör: namn". Kundcase anger vem som producerat det och att d365.se sammanfattat med länk till originalet.
- Event: eventdatum visas skilt från publiceringsdatum med status Kommande, Idag eller Genomfört. Dagen räknas i svensk tid.
- I fokus: utan filter en post per redaktionellt format (analys, intervju, kundcase). Med filter de främsta ur den filtrerade listan. Redaktionens befintliga fält "Manuell prioritering" på analyser går först, annars datum. Döljs vid färre än sex träffar, vid sökning och för Event.
- Samma post visas aldrig både i I fokus eller Kommande event och i flödet.

## 4. Föreslagen teknisk lösning för filter och indexering

- Filter är lägen på samma adress: `?typ=`, `?omrade=`, `?partner=`, `?q=`. Okända värden ignoreras.
- Canonical är alltid `/aktuellt/`, oavsett filter.
- Ett aktivt filter eller en sökning ger `noindex, follow`.
- Sitemapen innehåller bara `/aktuellt/`, aldrig filterlägen.
- Lösningen är redan inlagd i sidan och börjar gälla först när den läggs på `/aktuellt/`.

## 5. Verifiering

### Genomförda tester (faktiska resultat)

| Kontroll | Resultat |
|---|---|
| Regeltester | 28 tester godkända (flöde 20, mätspärr 3, befintlig översikt 5) |
| Noindex i levererad HTML | Byggd sajt: `forhandsvisning/aktuellt/index.html` innehåller `noindex, nofollow` redan före JavaScript. I webbläsaren: två robots-taggar, båda `noindex, nofollow` |
| Sitemap i byggd sajt | 0 förhandsvisningsadresser, 0 filteradresser i sex delsitemaps |
| Sitemap på d365.se | 688 adresser, 0 förhandsvisningsadresser, 0 filteradresser |
| Befintliga adresser på d365.se | `/aktuellt/`, `/partnernytt/`, `/d365-inside/`, `/events/`, `/webinar/` och en INSIDE-artikel: status 200, egen canonical, ingen robots-spärr |
| Samma sidor i byggd sajt | Titel och canonical identiska med d365.se |
| Mätning | Under hela körningen (tre skärmstorlekar, filter, klick vidare, väntan förbi den uppskjutna laddningen): inga anrop till Google, PostHog, Snitcher eller sajtens egna mätfunktioner. Samtyckesrutan visas inte |
| Skrivande anrop | Ett enda POST: den befintliga läsningen av partnernamn. Inga CRM-signaler |
| Månadsbrev | Befintligt formulär. Klick på Prenumerera gav meddelandet "Förhandsvisning: inget skickas" och inget anrop |
| Klick vidare | Partnernyhetens sida öppnades, fortfarande utan mätanrop |
| Filter | Kundcase 10 träffar, bara kundcase. Kundcase plus Business Central 6. Partner Columbus: bara Columbus som avsändare. Sökning "Copilot" 10 träffar. Tomt resultat visar text och återställning |
| I fokus följer filter | Nyheter och analyser: tre analyser. INSIDE (2 träffar), Event och sökning: dolt |
| Event | Kommande-sektionen visar ett event, 2026-12-08, märkt Idag. Passerade poster märks Genomfört. Reglerna för passerat, pågående, framtida och inga kommande är testade |
| Dubbletter | 0 dubbla kort i alla vyer, även efter "Visa fler" |
| Skärmar | 1440, 1280 och 390 px: ingen horisontell rullning, inga körfel |
| Meny | Sex val, rätt adresser, piltangenter flyttar fokus, Escape stänger. Mobilmenyn visar samma val |

### Kodbaserade bedömningar

- Kontraster: sidan använder sajtens befintliga färger för text och knappar. Ingen ny mätning är gjord.
- Tangentbord: filter är vanliga länkar och knappar med synlig fokusram. Bara menyn är provkörd med tangentbord.
- Premium påverkar inte ordningen: verifierat genom test av modellen, inte genom jämförelse mot avtalsregistret.

### Inte genomfört

- HTTP-huvuden och noindex på den publicerade adressen: kräver att förhandsvisningen publiceras. Hostingen kan inte skicka X-Robots-Tag, skyddet ligger i sidans robots-tagg.
- Fysisk mobil, skärmläsare.
- Ett framtida event längre fram än idag i verklig data (bara ett kommande event finns just nu).

## 6. Avvikelser från styrdokumentet

1. Menyn Aktuellt och en första version av översikten på `/aktuellt/` byggdes och publicerades tidigare idag, före version 2. Menyn är alltså redan synlig för besökare. Inget av det har ändrats nu.
2. Länken "Visa allt aktuellt" på startsidan finns redan.
3. I fokus har ingen egen redaktionell markering att luta sig mot: partnernyheternas "utvald" är ikryssad på nästan alla poster och ingen analys har manuell prioritering. Urvalet följer därför regeln i avsnitt 3.
4. Månadsbrevet visas via sidfotens befintliga anmälan i stället för ett extra formulär, annars hade det visats två gånger.
5. Passerade poster i eventkalendern visas inte i flödet (de finns på `/events/`). Under Event visas partnernas publicerade eventinlägg.
6. INSIDE och eventkalendern saknar produkttaggar och försvinner därför när ett produktområde väljs. 13 av 21 eventinlägg saknar eventdatum och visar då bara publiceringsdatum.
7. Sex poster saknar bild och visas med en textplatta. Thomas egna inlägg visas med hans porträtt, som på övriga sajten.

## 7. Produktionsinförande efter godkännande

1. Låt `/aktuellt` visa den nya sidan (ett byte av sida i ruttlistan).
2. Återställ menyns adresser (sker automatiskt, de avviker bara i förhandsvisningen).
3. Ta bort förhandsvisningens adress ur listan över isolerade förhandsvisningar och låt den leda till `/aktuellt/`.
4. Sätt sidans granskningsdatum och kontrollera titel, canonical och sitemap i bygget.

## 8. Återställning

Förhandsvisningen tas bort genom att ta bort dess rutt och dess rad i `src/lib/previewPaths.ts`. Efter ett produktionsinförande återställs den tidigare översikten genom att peka `/aktuellt` tillbaka på `Aktuellt.tsx`, som ligger kvar orörd.

## 9. Ändrade filer

Nya: `src/pages/Aktuellt2027.tsx`, `src/components/aktuellt/FeedCard.tsx`, `src/lib/aktuelltFeed.ts`, `src/hooks/useAktuelltFeed.ts`, `src/lib/previewPaths.ts`, `src/lib/previewTraffic.ts`, två testfiler.

Ändrade: `src/App.tsx` (rutt, spärr mot formulär och mätning i förhandsvisningens flik), `src/components/Navbar.tsx` (menyns adresser i förhandsvisningen), `vite-prerender-plugin.ts` (noindex-skal), samt mätspärren i `track.ts`, `buyerEvents.ts`, `siteIntelligence`, `trackFunnelEvent.ts`, `trackPartnerEvent.ts`, `useVisitorTracking.ts` och `main.tsx`. Spärren gäller bara medan fliken står på förhandsvisningen.

## 10. Kvarvarande risker

- Åtgärdat 2026-12-08: mätspärren följer adressen, inte fliken. Se `docs/AKTUELLT-2027-SLUTLIGA-JUSTERINGAR.md`.
- Flödet hämtas i webbläsaren. Sökmotorer ser därför rubrik och filter men inte korten förrän sidan förrenderas, vilket bör läggas till vid produktionsinförandet.
