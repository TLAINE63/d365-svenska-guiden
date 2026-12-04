# Månadsbrev från Claude CRM och filterstatistik

## Omfattning

### INSIDE i kundmånadsbrevet (2026-12-04)

CRM-paketet innehåller `inside-intervjuer.csv` med publicerade INSIDE-avsnitt och befintliga artikellänkar samt `kundbrev-inside-instruktion.txt` för Claude CRM. Befintliga artikelfält och brevets JSON-format är oförändrade.

- Lyft högst en relevant intervju efter månadens viktigaste guide eller förändringsanalys. Utelämna inslaget om ingen intervju passar.
- Led med kundens fråga och en källkontrollerad insikt, inte partnernamnet. Betalstatus styr aldrig urvalet.
- Märk inslaget **Partnerintervju · d365.se INSIDE** och länka till artikeln på d365.se (eller INSIDE-sidan när separat artikel saknas).
- CSV-beskrivningen är befintlig avsnittsbeskrivning, inte ett citat. Kontrollera samtalet eller artikeln innan en konkret insikt formuleras.
- Claude CRM behöver använda de två nya filerna när nästa kundbrev skapas. Uppladdat innehåll ändras inte automatiskt och inget brev skickas av denna ändring.

DEL 1–6 är införda för d365.se. DEL 7 för fpaa.se hör till ett annat projekt och är inte ändrad.

- `/redaktion/nyhetsbrev`, fliken **Utskick**, hanterar JSON-paket, förhandsvisning, testmejl och utskick.
- Endast administratörer kan använda de nya funktionerna. Redaktörer behåller åtkomst till prenumerantlistor och det gamla partnerbrevet tills bytet bekräftats.
- Uppladdad HTML och design ändras inte. Förhandsvisningen använder en iframe med sandbox utan skript.
- Riktiga mottagare kommer endast från aktiva `newsletter_subscribers` i vald lista med `contact_optout = false`.
- En leveransrad skapas före leverantörsanropet och unik `(issue_id, subscriber_id)` förhindrar dubbletter även vid avbrott.
- Utskick behandlas i grupper om 50 med en minuts paus. Kvarvarande platshållare stoppar det enskilda mejlet och loggas som misslyckat.
- Det gamla partnerbrevet stängs inte automatiskt. Först ett skickat nytt partnernummer och en separat redaktionell bekräftelse stänger det gamla formuläret.
- Riktigt utskick har inte startats.

## Verifiering a–g

| Kontroll | Resultat |
| --- | --- |
| a. Uppladdning utan inloggning | HTTP 401. Test och riktigt utskick utan inloggning gav också 401. |
| b. Ogiltigt paket | HTTP 400 med tydligt formatfel. FPAA-paket avvisades med instruktionen att ladda upp på fpaa.se. |
| c. Giltigt paket | HTTP 200 via inloggad filuppladdning. Partnernummer och mottagarantal sparades. |
| d. Testutskick | HTTP 200 till Thomas standardadress. Mejltjänsten returnerade message_id och ämnet började på `[TEST]`. Förhandsvisningen visade partnersektion, BC-block, hälsning och inga kvarvarande platshållare. Testlänken för avregistrering fungerade utan att ändra en prenumeration. Inkorgens visuella rendering har inte granskats. |
| e. Skicka före test | HTTP 409 med meddelandet att test krävs. |
| f. Publika läsningar | HTTP 200 med `[]` för `newsletter_issues`, `newsletter_deliveries` och `partner_filter_events`. |
| g. Dubbletter | Två databasinskrivningar för samma nummer och prenumerant gav exakt en leveransrad. Två verkliga utskick till testprenumeranter har inte körts eftersom inga riktiga utskick godkänts. |

Testnummer och tekniska leveransrader har tagits bort. Testmejlets normala leveranslogg behålls.

## Filterstatistik

- `/alla-d365-partners`, `/valjdynamics365partner` och `/jamfor-partners` loggar kända val av bransch, produkt, geografi och storlek.
- Sökningar loggas bara när hela sökordet motsvarar en känd bransch eller produkt. Fritext, IP, sessioner och besöks-ID:n lagras inte.
- `export-filter-stats` ger tolv månader med kolumnerna `month,site,dimension,value,filter_count,search_count`.
- Tre tekniska filteranrop gav HTTP 200 och exportraden `2026-11,d365.se,bransch,Tillverkningsindustri,3,0`. Testraderna togs bort.
- Hela CRM-paketet har kontrollerats och innehåller `filterstatistik.csv`.

## Automatiska och visuella kontroller

- 10 riktade Vitest-tester passerade.
- TypeScript-kontroll passerade.
- Inloggad redaktionskontroll visade att Skicka är spärrad före test och aktiv efter test.
- Dator och 595 px utan sidöverbredd eller JavaScript-fel.
- Publicerad användarfiltrering och riktigt utskick återstår tills sajten publicerats och Thomas godkänt testmejlet.
