# Branschsidor 2027, version 4: genomförande och verifiering

Datum: 2026-12-08. Inget är publicerat på d365.se. Partnerdata, matchning, rangordning, Min plans datamodell, CRM, köpstadier, adresser och SEO-uppgifter är oförändrade.

Märkning i rapporten: **[T]** provat i webbläsare eller mot registret i denna omgång, **[K]** läst i koden, **[E]** inte provat.

## A. Genomförda kodändringar

| Ändring | Var | Status |
|---|---|---|
| Ett besök på en branschsida sparar inte längre någon bransch | `src/pages/IndustryPage.tsx` (raden med `saveProfile` borttagen) | **[T]** |
| Branschen följer med som förslag i länken till Behovsguiden: `/kom-igang/?bransch=<bransch>` | `IndustrySections2027.tsx` | **[T]** |
| Texten under inledningen: "Innehållet har tagits fram med stöd av AI. Partneruppgifterna bygger på registrerad information i d365.se:s partnerregister." | `IndustryHero2027.tsx`, samt hjälptexten på den ordinarie branschsidans märke och raden under korten i branschöversikten | **[T]** i mallen, **[K]** övriga |
| Bildmärkning "AI-genererad illustrationsbild" | oförändrad sedan version 2 | **[T]** alla 21 |
| Sidvisningen mäts som tidigare på publicerade branschsidor | mätkoden är orörd | **[K]** |

Observera: borttagningen av sparandet och de två textändringarna ligger i den ordinarie koden och följer med nästa publicering, tillsammans med den redan godkända ändringen av AI-märkningen i branschöversikten.

## B. Förifyllnad i Behovsguiden

Ny kod: `industryFromParam` i `src/lib/behovsguide/prefill.ts` (godtar bara sajtens 21 standardbranscher), förslagsrutan i `src/components/behovsguide/fields.tsx` och kopplingen i `src/pages/Behovsguide.tsx`. Guidens frågor, regler och resultat är orörda.

| Fall | Vad besökaren ser | Vad som sparas | Status |
|---|---|---|---|
| Kommer från branschsida, ingen tidigare bransch | "Föreslagen bransch: Livsmedel & Processindustri. Förifyllt utifrån sidan ni kom från." med Bekräfta och Ändra. Fortsätt är avstängd tills besökaren valt. | Ingenting förrän Bekräfta | **[T]** |
| Bekräfta | Branschen står som valt svar i rullgardinen | Svaret sparas i guidens pågående svar. Min plan fylls som tidigare först när resultatet visas | **[T]** |
| Ändra | Tom rullgardin med alla branscher | Ingenting | **[T]** |
| Tidigare angiven bransch finns (Tillverkningsindustri) och länken säger Livsmedel | "Från Min plan: Tillverkningsindustri. Ni har tidigare angett denna bransch." med Ändra. Förslaget visas inte. | Tidigare uppgift oförändrad, även efter besök på andra branschsidor | **[T]** |
| Ogiltigt värde i länken (`hittepa`, `annan`, skriptkod) | Vanlig tom rullgardin | Ingenting | **[T]** |

Regeltest: `src/lib/behovsguide/__tests__/engine.test.ts`, "bransch från branschsidans länk".

Kvar att känna till:

- Webbläsare som besökt en branschsida före ändringen har redan en bransch sparad av det gamla beteendet. Den går inte att skilja från en uppgift besökaren själv angett och visas därför som "Från Min plan". **[K]**
- En bransch som följer med från en avbruten tidigare körning av guiden (inte från Min plan) visas som förut med "Vi har redan". **[K]**
- Övriga förifyllda fält (antal anställda, nuvarande system) har kvar "Vi har redan". **[K]**

## C. Produktberoende partneruppgifter

### Rättelse

Det finns ingen Finance & SCM-partner som har omsättning men saknar antal anställda. **[T]** mot registret 2026-12-08. Av sju partner med Finance & SCM har fyra både antal anställda och omsättning (Columbus, Fellowmind, Implema, Vivicta) och tre saknar båda (Cepheo, Texus, United Hours). Skillnaden i den tidigare tabellen (fem med geografi, fyra med storlek) beror på att Cepheo har geografi men inte storlek eller omsättning.

Bland alla 22 publicerade partner finns ytterligare två med ofullständiga produktvisa uppgifter, båda under Business Central: Caridea IT och Update Affärssystem. Kompletteringsunderlaget för alla fem ligger i en egen fil.

### Så hanterar dagens matchning uppgifterna (**[K]** `IndustryPage.tsx`, **[T]** för Tillverkningsindustri)

| Läge | Utan filter för storlek, omsättning eller geografi | Med sådant filter |
|---|---|---|
| Uppgiften matchar | Partnern visas | Partnern visas |
| Uppgiften saknas | Partnern visas om branschen finns registrerad | Partnern visas inte. Ett tomt fält räknas aldrig som träff och fylls inte med antaganden |
| Uppgiften matchar inte | Partnern visas om branschen finns registrerad | Partnern visas inte |

- Med filter måste ett och samma produktområde uppfylla bransch och alla valda filter. Uppgifter från olika produktområden kombineras inte.
- Är en produkt vald måste branschen finnas under just den produkten. Utan vald produkt räcker det att branschen finns någonstans hos partnern, även bara på partnernivå. En sådan partner försvinner så snart ett filter för storlek, omsättning eller geografi väljs.
- Ordningen är slumpad med ett fast frö per filterval. Ingen uppgift, och ingen kommersiell status, påverkar ordningen.
- Provat på Tillverkningsindustri: 11 partner utan filter, 6 med Finance & SCM, 4 med Finance & SCM och 250–999 anställda (Cepheo och Texus faller bort eftersom uppgiften saknas), 5 med Finance & SCM och Norden (Texus faller bort).

## D. Gemensam branschmall

- En adress per bransch: `/forhandsvisning/bransch/<bransch>/`, samt översikten `/forhandsvisning/branscher/`. Den tidigare pilotadressen `/forhandsvisning/bransch-livsmedel/` fungerar som förut.
- Samma sida och samma två byggstenar som i piloten. Allt som skiljer branscherna åt är en rad per bransch i `src/data/industryThemePrototype.ts`: färgton, bild, bildtext och ingress.
- Rubriken är branschens befintliga namn. Ingressen följer en mall och räknar bara upp områden som redan finns bland branschens registrerade affärsprocesser. Livsmedel har kvar den ingress som redan var godkänd.
- Utmaningar, affärsprocesser, fördjupningar, frågor, tillägg och partnerlista kommer oförändrade ur befintligt innehåll. Avsnitt utan innehåll visas inte. Inga produktrekommendationer per bransch.
- Fyra branscher har i dag ingen verifierad partner (Energi & Utilities, Media & Publishing, Utbildning, Hälsa- & sjukvård). Knappen lyder då "Hitta partners inom branschen" och listan visar grundprofilerna.

## E. Bilder och färger

Alla 21 bilder kommer ur det befintliga bildbiblioteket och skapades med bildgenerering 2026-12-07 enligt projektets historik. De tre bilder Thomas laddade upp (Grossist, Mode, Retail) används inte som inledningsbild, eftersom deras ursprung inte är registrerat. Ingen ny bild har skapats. Ingen bransch saknar användbar bild. Alla bilder är 1200 × 800 bildpunkter.

Kontrast, uträknad för alla 21: accentfärg mot vitt minst 6,7:1, accentfärg mot den mörka bakgrunden minst 7,0:1, vit text mot bakgrunden minst 13,5:1.

| Bransch | Vald bild | Accentfärg | Mörk bakgrund (HSL) | Accent (HSL) | Verifierade partner |
|---|---|---|---|---|---|
| Jordbruk & Skogsbruk | jordbruk-skogsbruk--2.jpg | Mossgrön | 95 28% 14% | 95 38% 26% | 1 |
| Livsmedel & Processindustri | livsmedel-processindustri--1.jpg | Skogsgrön | 152 38% 14% | 152 45% 28% | 4 |
| Tillverkningsindustri | tillverkning--2.jpg | Stålblå | 210 32% 17% | 210 42% 34% | 11 |
| Life Science / Medtech | life-science-medtech--2.jpg | Blågrön | 186 42% 14% | 186 55% 25% | 4 |
| Energi & Utilities | energi-utilities--1.jpg | Bärnsten | 40 40% 13% | 38 70% 26% | 0 |
| Bygg, Entreprenad & Installation | bygg-entreprenad--1.jpg | Varm jordton | 24 32% 16% | 24 48% 32% | 2 |
| Grossist & Distribution | grossist-distribution--91.jpg | Skifferblå | 200 28% 16% | 200 40% 28% | 9 |
| Retail & E-handel | retail-ehandel--6.jpg | Dämpad plommon | 318 26% 17% | 318 32% 34% | 9 |
| Mode, Sport & Textil | mode-sport-textil--3.jpg | Sand | 34 20% 17% | 34 32% 28% | 3 |
| Transport & Logistik | logistik-transport--1.jpg | Marinblå | 222 44% 15% | 222 50% 36% | 2 |
| Media & Publishing | media-publishing--1.jpg | Vinröd | 342 30% 17% | 342 40% 34% | 0 |
| Telekom & IT-tjänster | telekom-it-tjanster--1.jpg | Midnattsblå | 230 34% 17% | 230 40% 38% | 1 |
| Finans & Försäkring | finans-forsakring--1.jpg | Petrolblå | 205 45% 15% | 205 55% 28% | 2 |
| Fastighet & Förvaltning | fastighet-forvaltning--1.jpg | Stengrå | 30 8% 18% | 30 12% 32% | 1 |
| Konsulttjänster | konsulttjanster--2.jpg | Grafitblå | 215 20% 17% | 215 24% 34% | 7 |
| Uthyrningsverksamhet | uthyrning--1.jpg | Oliv | 55 30% 13% | 55 45% 22% | 1 |
| Offentlig sektor | offentlig-sektor--1.jpg | Grågrön | 165 20% 15% | 165 28% 26% | 1 |
| Utbildning | utbildning--1.jpg | Dämpad korall | 10 28% 18% | 10 40% 36% | 0 |
| Hälsa- & sjukvård | halsa-sjukvard--1.jpg | Havsgrön | 172 40% 14% | 172 50% 24% | 0 |
| Non-profit / Organisationer | nonprofit-organisationer--1.jpg | Salviagrön | 130 22% 15% | 130 30% 26% | 1 |
| Medlemsorganisationer | medlemsorganisationer--2.jpg | Havsblå | 192 30% 16% | 192 42% 26% | 2 |

Partnerantalet är det som knappen visade vid kontrollen och stämmer med registret samma dag.

## G. Teknisk verifiering

| Kontroll | Resultat |
|---|---|
| Vanligt branschbesök ändrar inte Min plan | **[T]** publicerad sida och förhandsvisning: ingen bransch sparad |
| Tidigare bekräftad bransch skrivs inte över | **[T]** |
| Förifyllnad i Behovsguiden | **[T]** se avsnitt B |
| Ogiltiga branschvärden | **[T]** tre värden, **[T]** regeltest |
| Partnerantal | **[T]** alla 21 mot registret |
| Produktvisa filter | **[T]** Tillverkningsindustri (produkt, storlek, geografi). **[K]** övriga branscher, samma kod |
| Saknade uppgifter ersätts inte | **[T]** Cepheo och Texus faller bort vid storleksfilter |
| Befintligt innehåll | **[T]** alla processer finns i sidan för alla 21 (6 till 9 per bransch), fördjupningen stängd tills den öppnas |
| Interna länkar | **[T]** länk till Behovsguiden och partnerlistan på alla 21. **[E]** övriga länkar klickades bara igenom på Livsmedel i förra omgången |
| Noindex | **[T]** alla 21, översikten, pilotadressen och okänd bransch |
| Mätspärr och CRM | **[T]** inga mätanrop och inga formuläranrop från någon av de 21 sidorna |
| Mätning efter att förhandsvisningen lämnats | **[T]** besöksmätningen skickas igen på Behovsguiden |
| Dator 1440 och mobil 390 | **[T]** alla 21 i båda bredderna: inget utanför skärmbredden, inga körfel, en huvudrubrik per sida |
| Publicerad branschsida | **[T]** gammal rubrik och gammal uppbyggnad kvar |
| Regeltester | **[T]** 2 398 av 2 400 godkända. De två som faller är de sedan tidigare kända (`/systemkollen/` och bildantal för Konsulttjänster) |
| Förrenderat bygge | **[E]** inte kört i denna omgång. Listan över förhandsvisningar läses av bygget och går att läsa in fristående |
| Skärmläsare, Safari, fysisk mobil | **[E]** |

## Faktisk kod jämfört med tidigare prototyptester

Testerna i version 3 gjordes mot den gamla koden och visade bara att guiden kunde läsa en redan sparad bransch. Allt i avsnitt A, B, D och G ovan är provat mot den kod som nu ligger i projektet.
