# Startsida 2027, kompakt redaktionell förhandsvisning

Granskad 2026-12-08. Förhandsvisning: `/forhandsvisning/startsida/`.
Ingen produktionspublicering har gjorts. Publicerad startsida, Navbar, Footer, partnerdata, navigationens adresser, köpstadier, matchning och integrationernas konfiguration är oförändrade.

## Jämförelse

Mätt i samma lokala körning med publicerat innehåll från befintliga källor och samma skärmstorlekar. Höjder inkluderar sidfot. Antal sektioner räknar `main > section`, inte varje underrubrik eller inbäddat avsnitt. Dynamiskt innehåll kan påverka höjden vid en senare mätning.

| Skärmbredd | Nuvarande höjd | Förhandsvisning | Minskning |
|---|---:|---:|---:|
| 1440 px | 14 437 px | 4 128 px | 71,4 % |
| 1280 px | 14 437 px | 4 128 px | 71,4 % |
| 390 px | 27 479 px | 8 968 px | 67,4 % |

Huvudsektioner: 14 till 7. Vid separat DOM-räkning: 148 länkelement och 66 knappar i nuvarande huvudinnehåll, 37 länkelement och 2 knappar i förhandsvisningen. Dessa är tekniska elementantal, inte unika destinationer; bildlänkar och titel kan gå till samma artikel. Meny och sidfot ingår inte i dessa antal.

## Struktur

1. Mörk inledning, Thomas befintliga foto och rådgivning samt alla fyra befintliga situationskort med ursprungliga destinationer.
2. Sex direkta verktygsingångar på ljus yta.
3. AI, Copilot och agenter med befintligt bildmaterial.
4. Business Central, Finance & Supply Chain och CRM, med en kompakt rad befintliga branschingångar.
5. Min plan.
6. Aktuellt inom Dynamics 365, tre separata kolumner: Aktuellt, Partnernytt och d365.se INSIDE.
7. Kort om d365.se, följt av befintlig sidfot med exakt ett nyhetsbrevsformulär.

## Gallring endast i förhandsvisningen

- Direktingångarna flyttas ut ur den mörka inledningen och samlas i en ljus verktygssektion.
- Produktöversikter och verksamhetsområdesnavigation samlas i en enda produktsektion.
- Branschblock blir en kompakt länkrad vid produktsektionen.
- Snabb överblick, stor partnerlista, partnerguideserien, dubbla analysingångar och sökformuläret upprepas inte.
- Stora statistikblock och rullande partnerlogotyper tas inte med.
- Separata artikel-, INSIDE- och inläggsblock ersätts av en redaktionell sektion med tre tydligt åtskilda innehållstyper. Inga fiktiva poster har skapats.
- Apptabell, fullständig FAQ, researchbilder, dubbla rådgivarpresentationer, ebook och relaterade länkar upprepas inte. Innehållet på deras befintliga sidor finns kvar.

## Destinationer och CTA

| Knapp | Befintlig adress |
|---|---|
| Starta behovsguiden | /kom-igang/ |
| Hitta rätt partner | /valjdynamics365partner/ |
| Vad kostar det? | /kostnad/ |
| Hitta expert eller konsult | /kompetens/ |
| Fråga d365.se | /fraga/ |
| Tillägg och appar | /kunskapscenter/dynamics-365-tillagg/ |
| Jämför partners | /jamfor-partners/ |
| Utforska AI och agenter | /ai/ |
| Öppna Min plan | /underlag/ |

Primär CTA heter Starta behovsguiden i förhandsvisningen eftersom den leder dit. Jämför partners används i stället för Jämför lösningar. Personlig rådgivning ligger i ett separat kort märkt Thomas Laine och Personlig vägledning; digitala frågor ligger i verktygssektionen. Personerna nämns inte på nytt i om-avsnittet, ingen felstavning av Michael Uman läggs därför till.

## Innehållskällor

Aktuellt: usePublishedAktuellt, endast publicerade analyser. Partnernytt: usePublishedPartnerNews, endast publicerat partnerinnehåll, inklusive event och kundcase. INSIDE: publicerade videor från INSIDE-kanalen och befintliga publicerade reservavsnitt med redaktionella artikelkopplingar. Upp till tre poster per modul, utan att fylla ut när färre finns. Datum hämtas från befintliga publiceringsfält. Källadress/explicit artikelkoppling används för att undvika samma post i flera moduler.

Senaste Aktuellt-posten saknar egen artikelbild, så Thomas befintliga porträtt används som avsändarbild för hans egen post. Andra poster utan bild visar ett neutralt redaktionellt symbolfält, inte en påhittad nyhetsbild.

## Kontroll och statistikskydd

- Desktop 1440 px, laptop 1280 px och mobil 390 px: ingen sidoöverbredd eller JavaScript-sidfel.
- Menylänkar och adresser identiska mot nuvarande startsida vid alla tre bredder.
- Samtliga sex verktygslänkar och Behovsguidens huvudknapp provade med faktisk navigering.
- Thomas frågeformulär öppnat. Inget fråge-/rådgivningsärende skickat.
- Nyhetsbrevsformulär provat med testadress, inskick stoppades innan någon begäran nådde tjänsten.
- Test med sparat statistik- och marknadsföringssamtycke: noll mät- eller formuläranrop efter att Google-bootstrap och partnerhändelser fått samma förhandsvisningsskydd.
- 36 tester godkända i fem relevanta testfiler. Automatisk byggkontroll: build OK.
- noindex/nofollow på förhandsvisningen och ingen förhandsvisningsadress i sitemap.

Förhandsvisningen sätter en sessionsflagga endast i den öppnade fliken. Även vidareklick till befintliga verktyg i samma flik hålls utanför mätningen, och formulärinsändningar stoppas. Stäng testfliken och öppna en ny vanlig flik för ordinarie användning. Ingen ny mätpunkt, stadieklassificering eller CRM-integration skapas.

## Leverans

Skärmbilder i full sidlängd har sammanfogats från skärmbilder av synliga skärmavsnitt, med menyn endast överst för att undvika upprepade fasta menyer. Före- och efterbilder finns för samtliga tre skärmbredder.

Publicering väntar på Thomas visuella godkännande. Fysisk iPhone-kontroll är inte gjord.
