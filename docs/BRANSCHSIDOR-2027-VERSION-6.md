# Branschsidor 2027, version 6: genomförande och slutkontroll

Datum: 2026-12-08. Allt nedan är provat efter genomförandet. Inget är publicerat.

## A. Tidigare sparad bransch
- Behovsguiden visar en sparad bransch som frågan "Tidigare sparad bransch – stämmer den fortfarande?" med branschens namn, Bekräfta och Ändra. Texten "Från Min plan" används inte längre.
- Provat i webbläsare: Bekräfta visar "Bekräftad bransch", Ändra öppnar listan. Den sparade uppgiften låg kvar oförändrad i webbläsarens lagring i båda fallen.
- Ingen schemaändring. Bekräftelsen gäller bara den pågående körningen; ursprung, bekräftelsestatus och tidsstämpel hör till Min plan-projektet.

## B. Branscher och partnerutbud
Regeln ligger i src/lib/industryPartnerCta.ts och har ett eget regeltest.

| Läge | Knapp i inledningen | Efter klick |
|---|---|---|
| Verifierade partner finns | Hitta N partners inom branschen | Partnerlistan, N kort med verifierade partner; grundprofiler under egen rubrik |
| Bara grundprofiler | Utforska N partners inom branschen | Partnerlistan, rubriken "N partners med grundprofil" och förklaringen att uppgifterna inte bekräftats av partnern |
| Inga registrerade partner | Få hjälp att hitta rätt partner | Den befintliga personliga rådgivningen öppnas direkt |

Uppmätt på alla 21 sidor (knappens antal jämfört med antalet kort i listan):

| Bransch | Knapp | Verifierade | Grundprofiler |
|---|---|---|---|
| Jordbruk & Skogsbruk | Hitta en partner | 1 | 1 |
| Livsmedel & Processindustri | Hitta 4 partners | 4 | 5 |
| Tillverkningsindustri | Hitta 11 partners | 11 | 13 |
| Life Science / Medtech | Hitta 4 partners | 4 | 6 |
| Energi & Utilities | Utforska 7 partners | 0 | 7 |
| Bygg, Entreprenad & Installation | Hitta 2 partners | 2 | 6 |
| Grossist & Distribution | Hitta 9 partners | 9 | 17 |
| Retail & E-handel | Hitta 9 partners | 9 | 11 |
| Mode, Sport & Textil | Hitta 3 partners | 3 | 1 |
| Transport & Logistik | Hitta 2 partners | 2 | 9 |
| Media & Publishing | Få hjälp att hitta rätt partner | 0 | 0 |
| Telekom & IT-tjänster | Hitta en partner | 1 | 17 |
| Finans & Försäkring | Hitta 2 partners | 2 | 12 |
| Fastighet & Förvaltning | Hitta en partner | 1 | 2 |
| Konsulttjänster | Hitta 7 partners | 7 | 11 |
| Uthyrningsverksamhet | Hitta en partner | 1 | 1 |
| Offentlig sektor | Hitta en partner | 1 | 8 |
| Utbildning | Få hjälp att hitta rätt partner | 0 | 0 |
| Hälsa- & sjukvård | Få hjälp att hitta rätt partner | 0 | 0 |
| Non-profit / Organisationer | Hitta en partner | 1 | 0 |
| Medlemsorganisationer | Hitta 2 partners | 2 | 0 |

Avvikelser och rättelser:
- Energi & Utilities visar 7, inte 19. Talet 19 i version 5 kom från en för bred sökning i registret. Partnerlistans befintliga regel visar högst tre branscher per grundprofil, och då matchar 7. Knappen följer listan.
- När en bransch har verifierade partner räknar knappen bara dem (som tidigare godkänt). Grundprofilerna visas också efter klick, under egen rubrik. Ska knappen räkna allt som visas är det en ändring på ett ställe.
- Konsulttjänster visar 7 i stället för 8 eftersom Point Taken sedan 2026-12-08 kl. 14:15 inte längre är publicerad i registret. Ändringen är inte gjord i detta arbete.
- Filter som inte ger någon träff och där inga grundprofiler finns visar rådgivningen och länken "Rensa filter och visa alla partners inom branschen".
- Matchning och ordning är orörda.

## C. Ingresser
Thomas 21 texter är inlagda ordagrant. Kontrollerade mot varje branschs registrerade processer, utmaningar och roller; ingen text pekar ut en produkt. Rubriken för Hälsa- & sjukvård följer sajtens fasta branschnamn (med bindestreck).

## D. Partnerkompletteringar
Underlaget är uppdaterat efter registrets läge kl. 15:50: Cepheo, Texus, United Hours och Caridea IT har fått sina uppgifter kompletterade under eftermiddagen (inte av detta arbete). Kvar: geografi för Update Affärssystem. Inga profileringslänkar står i underlaget och inga visas publikt.

## E. Visuell leverans
Skärmbilder av alla 21 inledningar i tre grupper om sju, sex mobilbilder samt bilder av läget utan partner och frågan om sparad bransch ligger i Files-samlingen "Branschsidor 2027 pilot".

## F. Teknisk slutkontroll

| Kontroll | Resultat |
|---|---|
| Fullt bygge | 822 av 822 adresser förrenderade, SEO-kontrollen godkänd |
| Publicerade branschsidor | Oförändrad uppbyggnad, egen titel och canonical, en h1 |
| Förhandsvisningar | noindex, nofollow i förrenderad HTML; inga förhandsvisningsadresser i sajtkartan |
| Mätning i förhandsvisning | 0 mätanrop på 21 sidor |
| Återupptagen mätning | Inte körd på nytt; koden är oförändrad sedan version 4 där den provades |
| Interna länkar | 363 unika länkar på de 21 sidorna; alla leder till en befintlig sida |
| Körfel och breddspill | Inga på 21 sidor (1440 px) och 6 sidor (390 px) |
| En h1 per sida | Ja, alla 21 |
| Kontrast | Färgerna är oförändrade sedan version 4 (lägst 6,7:1); inte mätt på nytt |
| Regeltester | 2 402 godkända, 2 kända fel som fanns före (menylänk till /systemkollen/, bildantal för Konsulttjänster) |
| Safari, fysisk mobil, skärmläsare | Inte provat |

## Ändringar i ordinarie kod som följer med nästa publicering
1. Behovsguiden: frågan "Tidigare sparad bransch – stämmer den fortfarande?" (denna version).
2. Behovsguiden: förslag från `?bransch=` med Bekräfta och Ändra (version 4).
3. Branschsidor: ett sidbesök sparar inte längre bransch (version 4).
4. Branschöversikten: AI-symbolen borttagen, gemensam bildtext (version 4).

Allt annat ligger bakom förhandsvisningsadresserna.

## Återställning
Förhandsvisningen påverkar inga publicerade sidor. De fyra punkterna ovan återställs genom att återgå till versionen före respektive ändring i projektets historik.
