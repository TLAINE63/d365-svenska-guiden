# Aktuellt 2027, slutliga justeringar

Datum: 2026-12-08. Underlag: "AKTUELLT 2027 – SLUTLIGA JUSTERINGAR". Allt nedan gäller förhandsvisningen `/forhandsvisning/aktuellt/`. Ingenting är publicerat och inga uppgifter i databasen är ändrade.

## A. Visuella justeringar (genomförda i förhandsvisningen)

- Filtersektionen är lägre: mindre luft över rubriken och mellan raderna, och raden under filtren tar bara plats när ett filter är aktivt.
- Alla filter finns kvar: innehållstyp, produktområde, partner, sökning, "Filter: ..." med antal träffar och "Återställ filter".
- Texten "Varje kort visar vem som står bakom innehållet" är borttagen.
- Texten "Ordningen följer publiceringsdatum, inte partnernas avtal" är borttagen.
- Rubriken Senaste publicerat och ordningen nyast först är oförändrade. I fokus, korten och avsändarmärkningen är oförändrade.

## B. Faktiskt produktionsläge

Avläst 2026-12-08 kl. 11:26 svensk tid, dels från publiceringsuppgifterna, dels genom att hämta sidorna från d365.se.

Senaste publicering: 2026-12-08 kl. 10:57 svensk tid, version `e73accb4b`.

| Del | Publicerat på d365.se | Återstår | Återställning |
|---|---|---|---|
| Startsidan | Startsida 2027 (rubriken "Vilken situation befinner ni er i?" finns i levererad sida), inklusive tydligare hovring på situationsrutorna och mer luft överst | Inget | Den tidigare startsidan finns i versionen före `cd025540a` och kan läggas tillbaka som en fil |
| Aktuellt (`/aktuellt/`) | Första versionen: översikt med flikarna Alla, Nyheter & analyser, Partnernytt, Kundcase, INSIDE och Event (`Aktuellt.tsx`) | Byta till Aktuellt 2027 efter godkännande | Före bytet: ingenting att återställa. Efter bytet: peka `/aktuellt` tillbaka på `Aktuellt.tsx`, som ligger kvar orörd |
| Toppmenyn | Samlad meny Aktuellt med sex val som leder till `/aktuellt/` och dess flikar, `/partnernytt/` och `/d365-inside/`. Övriga menyer oförändrade | Inget | Menyn före sammanslagningen finns i versionen före `a9039cef6` |
| Aktuellt 2027 | Inte publicerad. `/forhandsvisning/aktuellt/` finns inte på d365.se | Godkännande, byte på `/aktuellt/`, förrendering av flödet, granskningsdatum | Ta bort förhandsvisningens rutt och dess rad i `src/lib/previewPaths.ts` |
| Dagens justeringar (A och C) | Inte publicerade | Följer med vid nästa publicering | Versionen före denna ändring |

Observera: nästa gång sajten publiceras följer förhandsvisningen med som en dold sida utan länkar, med noindex och utan mätning. `/aktuellt/` ändras inte av det. Vill du att förhandsvisningen inte ska finnas på d365.se alls behöver publiceringen vänta tills bytet är godkänt.

## C. Mätning

Orsak: spärren satte en markering i flikens sessionslagring när förhandsvisningen öppnades och läste sedan den markeringen på alla sidor. Dessutom stängdes Googles mätskript av vid sidladdningen och startades aldrig igen i samma flik. Det var avsiktligt byggt så, men för brett.

Lösning: spärren följer nu adressen, inte fliken.

- På förhandsvisningen: ingen mätning, inga formulär, som förut.
- När besökaren går vidare till en vanlig sida laddas sidan om en gång. Den startar då precis som vid ett vanligt besök, med alla ordinarie mätningar.
- Går man tillbaka till förhandsvisningen laddas den om och är tyst igen.
- Den gamla markeringen tas bort, så flikar som redan öppnat förhandsvisningen mäts igen.
- Buyer Intelligence, CRM-signaler och övrig mätlogik är inte ändrade. Bara villkoret "är detta en förhandsvisning" har bytts.

Verifiering med faktiska nätverksanrop (webbläsare mot utvecklingsservern; anropen fångades upp innan de nådde statistiken så att inga testbesök räknas):

| Steg | Mätanrop |
|---|---|
| 1. Referens: vanligt besök direkt på `/partnernytt/` | track-visitor, track-funnel-event, Googles mätskript |
| 2. Förhandsvisningen, inklusive klick på filtret Kundcase, 7 sekunder | Inga |
| 3. Klick i menyn vidare till `/partnernytt/` i samma flik | track-visitor, track-funnel-event, Googles mätskript. Samma som referensen. Alla anrop gjordes från `/partnernytt/`, inget från förhandsvisningen |
| 4. Bakåt till förhandsvisningen, 7 sekunder | Inga |

Sex regeltester för spärren är godkända. Inte kontrollerat: PostHog och Snitcher startar bara på d365.se och efter samtycke, så de syntes inte i något av stegen, inte heller i referensen.

## D. Produkttaggar för d365.se INSIDE och event

Nuläge:

- d365.se INSIDE: båda publicerade avsnitten har redan produkttaggar i videobiblioteket (fältet för produktgrupper, högst fyra, redigeras per video i Redaktionen). Taggarna föreslogs av AI när videon lades in: 4PS-avsnittet har Business Central, Vivicta-avsnittet har Business Central, Finance & Supply Chain och Sales. Aktuellt-flödet läser inte fältet i dag, därför försvinner INSIDE när ett produktområde väljs.
- Partnernas eventinlägg (Partnernytt): har redan produkttaggar, satta per inlägg.
- Eventkalendern: har inget fält för produkt.

Förslag inom befintlig modell, inga nya tabeller:

1. INSIDE: flödet läser videons befintliga produkttaggar. Före det går redaktören igenom de två avsnitten och behåller bara de områden som samtalet faktiskt handlar om (Vivictas tre taggar är ett AI-förslag och bör kontrolleras mot innehållet). Inga taggar hämtas från partnerns profil.
2. Eventkalendern, två alternativ:
   - a) Ingen ändring: kalenderns event visas under "Alla" och "Event" men inte när ett produktområde är valt. Ingen ny uppgift att underhålla.
   - b) Ett valfritt fält för produktområde på eventet, som redaktören fyller i vid godkännandet. Det är en ny kolumn i den befintliga eventtabellen, ingen ny tabell. Tomt fält betyder ingen tagg. Befintliga event lämnas otaggade tills någon sätter en tagg för hand.

Inget av detta är genomfört. Ingen massuppdatering föreslås.

## E. Eventinlägg utan eventdatum (13 st)

Alla 13 är partnerinlägg i Partnernytt av typen event eller webinar. De har ingen egen sida på d365.se utan länkar till källan. Datumet "Publicerad" är publiceringsdatum och har inte använts som eventdatum. I förhandsvisningen visas de aldrig under Kommande event.

| Nr | Rubrik | Typ | Arrangör | Befintlig adress | Publicerad | Tillgänglig källinformation |
|---|---|---|---|---|---|---|
| 1 | Första advent – I kodens namn, vad har du gjort? | event | CRMK (CRM-Konsulterna) | [källa](https://www.linkedin.com/posts/crm-konsulterna_f%C3%B6rsta-advent-i-kodens-namn-vad-har-activity-7531983577635352576-nZSy) | 2026-11-30 | 🕯️Första advent – I kodens namn, vad har du gjort?!? Första advent är här och vi drar igång årets adventskalender! I fyra avsnitt fram till jul får vi följa vår AI-agent… |
| 2 | Bankintegrationer i Microsoft Dynamics 365 – måste det vara ett stort och komplicerat proj… | webinar | Implema AB | [källa](https://www.linkedin.com/posts/implema-ab_bankintegrationer-i-microsoft-dynamics-365-activity-7529101881017565184-SmOH) | 2026-11-20 | Bankintegrationer i Microsoft Dynamics 365 – måste det vara ett stort och komplicerat projekt? Inte alls. Ofta räcker det att börja med ett enda betalningsflöde och sedan… |
| 3 | Frågor om AI och affärssystem? 👀 Få svaren i vårt senaste webbinarium! Tillsammans med Mic… | webinar | Modia | [källa](https://lnkd.in/p/d2qDQ3r4) | 2026-11-20 | Frågor om AI och affärssystem? 👀 Få svaren i vårt senaste webbinarium! Tillsammans med Microsoft och Upheads Sverige pratar vi om hur AI förändrar Business Central, vad s… |
| 4 | #nabsolutions #nab25conf / NAB Solutions AB | event | NAB Solutions | [källa](https://www.linkedin.com/posts/nab-solutions-ab_nabsolutions-nab25conf-activity-7521828383891087360-wbXH) | 2026-11-02 | AI förändrar hur vi arbetar. Men människorna finns kvar. Kanske gör det de riktiga mötena ännu viktigare? Så när vi nu rundar av NAB25Conf för den här gången gör vi det m… |
| 5 | Johan Adenmark på Directions / NAB Solutions AB | event | NAB Solutions | [källa](https://www.linkedin.com/posts/nab-solutions-ab_johan-adenmark-p%C3%A5-directions-activity-7523003464352964609-n_HX) | 2026-11-02 | Tillbaka från några inspirerande dagar på Directions EMEA i Paris! Förra året pratade Johan Adenmark på scen om hur AI kommer att förändra vår bransch. I år följde han up… |
| 6 | #nabsolutions #nab25conf / NAB Solutions AB | event | NAB Solutions | [källa](https://www.linkedin.com/posts/nab-solutions-ab_nabsolutions-nab25conf-activity-7520743364296650752-aS8K) | 2026-10-27 | På NAB25Conf delade Microsofts Anders Risberg sitt perspektiv på den AI-förflyttning vi befinner oss mitt i. Tekniken är redo. Människorna är redo. Men är våra organisati… |
| 7 | #thesiroccosessions #customerloyalty #retailmarketing #aiinretail #crm #groceryretail #dub… | webinar | Sirocco Group | [källa](https://www.linkedin.com/posts/sirocco-ab_thesiroccosessions-customerloyalty-retailmarketing-activity-7520764642818797568-oYzv) | 2026-10-27 | What happens when a grocery retailer stops treating loyalty as a points scheme and starts treating it as a revenue engine? In the latest episode of The Sirocco Sessions,… |
| 8 | Betalar ni för rätt Dynamics 365-licenser – och vet ni varför de behövs? | webinar | Implema AB | [källa](https://www.linkedin.com/posts/implema-ab_betalar-ni-f%C3%B6r-r%C3%A4tt-dynamics-365-licenser-activity-7508784112091181057-S_-J) | 2026-09-28 | Många företag har koll på vilka licenser de betalar för. Men inte alltid på vilka roller och behörigheter som faktiskt driver licensbehovet. I ett nytt avsnitt av Implema… |
| 9 | 25th Anniversary Conference - NAB - 25th Anniversary | event | NAB Solutions | [källa](https://www.linkedin.com/posts/nab-solutions-ab_25th-anniversary-conference-nab-25th-activity-7510346408118542337-tUcc) | 2026-09-28 | Vi är glada att kunna välkomna Anders Risberg, Enterprise Partner Sales Lead på Microsoft Sverige, till NAB 25 CONF. Med över 20 års erfarenhet från IT-branschen och med… |
| 10 | Imorgon öppnar Ekonomi & Företag | event | NAB Solutions | [källa](https://www.linkedin.com/posts/nab-solutions-ab_imorgon-%C3%B6ppnar-ekonomi-f%C3%B6retag-under-tv%C3%A5-activity-7508134293462872064-pWh3) | 2026-09-23 | Under två dagar kommer vi på NAB att prata om något som många företag funderar på just nu: Hur skapar man rätt förutsättningar för tillväxt, effektivisering och AI? I vår… |
| 11 | Vilken kväll vi hade igår – i sann communityanda! | event | CRMK (CRM-Konsulterna) | [källa](https://www.linkedin.com/posts/crm-konsulterna_vilken-kv%C3%A4ll-vi-hade-ig%C3%A5r-i-sann-communityanda-activity-7506273610924396544-0pDd) | 2026-09-23 | Vi på CRMK fick äran att vara värd för Power Platform Community Sweden (PPCS) första Stockholmsträff för hösten – en kväll fylld av kunskapsdelning, inspiration och många… |
| 12 | Dags att lära nytt – AI förändrar hur vi bygger i Power Platform. Den 24 november håller v… | event | CRMK (CRM-Konsulterna) | [källa](https://www.linkedin.com/posts/crm-konsulterna_dags-att-l%C3%A4ra-nytt-ai-f%C3%B6r%C3%A4ndrar-hur-vi-activity-7502614128566644736-e9Yi) | 2026-09-08 | Dags att lära nytt – AI förändrar hur vi bygger i Power Platform. Den 24 november håller vår Sara Lagerquist, Microsoft MVP, en hands-on workshop under DynUG - Dynamics U… |
| 13 | Så gör du CRM till motorn i din affär | webinar | NAB Solutions | [källa](https://www.linkedin.com/posts/nab-solutions-ab_s%C3%A5-g%C3%B6r-du-crm-till-motorn-i-din-aff%C3%A4r-nab-activity-7495852121070952448-Q2vv) | 2026-08-21 | Vad är ett CRM för er? Ett CRM ska inte bara hålla ordning på kunder. Det ska hjälpa er att göra bättre affärer. Rätt CRM ger säljet bättre koll på pipeline, skapar struk… |

Kalkylbladet `event-utan-eventdatum.csv` innehåller samma lista med fullständig källadress, produkttaggar och en tom kolumn för verifierat eventdatum.

Iakttagelse ur källtexterna, inte verifierad mot källan: flera inlägg är återblickar på genomförda event (nr 4, 5, 6, 11) eller inspelningar (nr 3). Nr 12 nämner "den 24 november" i texten. Ett eventdatum bör bara läggas in efter kontroll mot källan.

## F. Markeringen Utvald

- Fältet "utvald" finns på varje partnernyhet. 85 av 89 publicerade poster har det ikryssat.
- Orsak: formuläret för ny partnernyhet i admin har värdet förvalt som ja, och det finns ingen synlig ruta för att ändra det. De fyra som saknar markeringen är produktnyheter; hur de lades in är inte utrett.
- Fältet läses inte av någon publik sida: varken startsidan, Partnernytt, partnerprofilerna, produktsidorna eller Aktuellt sorterar eller filtrerar på det. Detsamma gäller "Visa på startsidan" och de övriga placeringsvalen, som sparas men inte längre styr något eftersom allt publicerat visas överallt.
- Slutsats: markeringen är i praktiken ett tekniskt standardvärde, inte ett redaktionellt urval. Den går inte att använda för I fokus som den ser ut i dag.
- Inga markeringar och ingen betydelse har ändrats.

## Avvikelser och kvarstående

- Punkt F i dokumentet slutade efter "Ändra inte befintliga markeringar eller deras betydelse". Om något följde därefter har det inte kommit med.
- Admin och Redaktionen har inte öppnats i webbläsare; uppgifterna i D och F kommer från koden och databasen.
