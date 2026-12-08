# Branschsidor 2027, version 7: slutkontroll och publiceringsunderlag

Datum: 2026-12-08. Status: byggt och kontrollerat i förhandsvisningen, inte publicerat.

## A. Partnerknappen
- Knappen räknar alla partners i listan: "Utforska N partners inom branschen" ("en partner" vid en).
- Under knappen: "4 verifierade partnerprofiler · 8 grundprofiler". En kategori utan träffar visas inte.
- Inga partners: "Få hjälp att hitta rätt partner" (rådgivningen), utan rad under.
- Den förrenderade sidan och tiden innan båda partnerkällorna är hämtade visar "Utforska partners inom branschen" utan antal, eftersom den förrenderade sidan saknar grundprofiler och har ett förenklat urval av verifierade partners.
- Matchning, ordning och verifieringskriterier är orörda.

Kontrollerat i webbläsaren på alla 21 sidor, dator (1280) och mobil (390): knappens tal och radens tal är lika med antalet kort i listan.

| Bransch | Knapp | Verifierade | Grundprofiler |
| --- | --- | --- | --- |
| Jordbruk & Skogsbruk | 2 | 1 | 1 |
| Livsmedel & Processindustri | 9 | 4 | 5 |
| Tillverkningsindustri | 24 | 11 | 13 |
| Life Science / Medtech | 10 | 4 | 6 |
| Energi & Utilities | 7 | 0 | 7 |
| Bygg, Entreprenad & Installation | 8 | 2 | 6 |
| Grossist & Distribution | 26 | 9 | 17 |
| Retail & E-handel | 20 | 9 | 11 |
| Mode, Sport & Textil | 4 | 3 | 1 |
| Transport & Logistik | 11 | 2 | 9 |
| Media & Publishing | rådgivning | 0 | 0 |
| Telekom & IT-tjänster | 18 | 1 | 17 |
| Finans & Försäkring | 14 | 2 | 12 |
| Fastighet & Förvaltning | 3 | 1 | 2 |
| Konsulttjänster | 18 | 7 | 11 |
| Uthyrningsverksamhet | 2 | 1 | 1 |
| Offentlig sektor | 9 | 1 | 8 |
| Utbildning | rådgivning | 0 | 0 |
| Hälsa- & sjukvård | rådgivning | 0 | 0 |
| Non-profit / Organisationer | 1 | 1 | 0 |
| Medlemsorganisationer | 2 | 2 | 0 |

## B. Point Taken
Avpublicerad av Thomas, avsiktligt. Finns inte i partnerlistor, antal, branschsidornas HTML eller sajtkartan efter bygget. Inget återpubliceras.

## C. Partneruppgifter (lästa i registret, inget ändrat)
- Cepheo: Business Central, F&SCM och Sales har branscher; Business Central och F&SCM har kundstorlek. Omsättning saknas.
- Texus: F&SCM, Tillverkningsindustri, kundstorlek 250 till över 5 000. Omsättning saknas.
- United Hours: F&SCM, Retail & E-handel, kundstorlek 250 till över 5 000. Omsättning saknas.
- Caridea IT: Business Central, två branscher, kundstorlek 100 till 4 999. Omsättning saknas.
- Update Affärssystem: Business Central, Grossist & Distribution, kundstorlek 1 till 249. Produktvis geografi och omsättning saknas.
Filtren för kundstorlek och bransch läser dessa fält. Varje partners träff i varje filterval är inte klickad igenom.

## D. Slutkontroll
- 21 sidor på ordinarie adresser i den nya mallen, dator och mobil: en h1, ingen sidbredd utanför skärmen, inga körfel, brödsmulor 48 px (dator) och 32 px (mobil) under menyn.
- Byggd HTML: mallen finns i den förrenderade sidan, canonical är /branscher/<bransch>/, ingen noindex, titel högst 64 tecken, beskrivning högst 157 tecken, brödsmule- och frågeuppmärkning finns. Sajtkartan har 21 branschadresser och inga förhandsvisningsadresser.
- Gamla förhandsvisningsadresser leder till de publicerade sidorna. Listan över spärrade förhandsvisningar är tom, så sidorna mäts som vanliga besök.
- Återställning: INDUSTRY_PAGES_2027_LIVE i src/data/industryThemePrototype.ts sätts till false, så visas den tidigare sidan.
- Granskningsdatum för de 21 sidorna satt till 2026-12-08.

Inte kontrollerat i denna omgång: Safari/WebKit, fysisk mobil, skärmläsare, uppmätt kontrast för den nya raden under knappen (samma färg som ingressen), att besök faktiskt landar i mätverktygen på d365.se, samt Min plan och CRM (koden är orörd sedan version 4 och 6).

## Regeltester
2 403 godkända, 2 kända fel:
1. Menyn länkar till /systemkollen/, som inte har någon sida.
2. Konsulttjänster har sex Premiumpartner men fem bilder i bildbiblioteket. Felet fanns före avpubliceringen av Point Taken och beror inte på den.

## E. Vad en publicering innehåller
Senaste publicering: 2026-12-08 kl. 15:58 (version 6, med förhandsvisningarna). Nytt sedan dess:
1. Partnerknappen enligt A.
2. Nya mallen på /branscher/<bransch>/ för alla 21 branscher.
3. Förhandsvisningsadresserna ersatta av vidarebefordran.
4. Uppdaterade partneruppgifter ur registret (Point Taken borta ur partnerdata och sajtkarta, kompletteringarna för Cepheo, Texus, United Hours, Caridea IT och Update Affärssystem).
Inget annat utvecklingsarbete ligger opublicerat.
