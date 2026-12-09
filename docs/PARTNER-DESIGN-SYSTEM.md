# Partner Design System

Gemensam designstandard för hur en partner presenteras på d365.se, businesscentral.se och d365guide.com.
Upprättad 2026-12-08 på uppdrag av Thomas Laine. d365.se är designmaster och master för partneridentitet och varumärkesdata.

Referens: https://d365.se/partner/nab-solutions/business-central/ (komponenten `PartnerBrandHeroCompact`).
Den befintliga partnerpresentationen är inte omritad. Allt nedan är avläst ur den faktiska implementationen och uppmätt i webbläsaren.

## 1. Komponentfamiljen

| Komponent | Fil | Status |
|---|---|---|
| PartnerBrandHeroCompact | `src/components/partner/PartnerBrandHeroCompact.tsx` | Originalet. Används av alla publicerade Premiumprofiler. Oförändrat utseende. |
| PartnerBrandCard | `src/components/partner-brand/PartnerBrandCard.tsx` | Godkänd för Premiumlistor 2026-12-09. Varianten opening bäddar in profilens identitet i befintliga kort; produktuppgifter och åtgärder bevaras. |
| PartnerBrandCompare | `src/components/partner-brand/PartnerBrandCompare.tsx` | Ny. Varumärkeshuvud per partner i en jämförelse. Används inte på någon publicerad sida. |
| PartnerBrandNewsletter | `src/components/partner-brand/partnerBrandNewsletter.ts` | Ny. Partnerblock som e-postkod. Skickar ingenting. |

Gemensamt för alla fyra: `brandVars.ts` (färgvariabler, toppstreck, reservdesign, typsnitt, etiketter) och `types.ts` (varumärkesmodellen).
Förhandsvisning av de tre nya: `/forhandsvisning/partner-design-system/` (noindex, inte i sajtkartan).

Beroenden i originalet: `@/components/ui/button` (shadcn), `react-router-dom` (`Link`), `lucide-react`, `@/lib/optimizedLogo`, `@/lib/nowrapBrand`, `@/lib/conversionCtas` (knapptexter), `@/data/partnerBrandThemePrototype` (typen `PartnerBrandTheme`).
De tre nya delarna beror bara på React, `@/lib/nowrapBrand` och `@/lib/optimizedLogo`, och tar sajtens länkkomponent som egenskap (`linkAs`).

## 2. Designtokens

Varumärket bärs av sex CSS-variabler som sätts på komponentens yttersta element (`partnerBrandVars`):

| Variabel | Värde | Används till |
|---|---|---|
| `--bh-bg` | partnerns bakgrundsfärg | ytans bakgrund och bildens toning |
| `--bh-fg` | `#ffffff` vid mörkt uttryck, `#1f2a33` vid ljust | rubriker och text |
| `--bh-a` | primär varumärkesfärg | 70 % av toppstrecket, punkterna |
| `--bh-b` | sekundär varumärkesfärg | 30 % av toppstrecket |
| `--bh-soft` | `color-mix(in srgb, fg 80%, bg)` | ingress, undertext, källrad |
| `--bh-line` | `color-mix(in srgb, fg 26%, bg)` | taggarnas kant, avdelarlinjen |

Toppstrecket: 4 px högt, `linear-gradient(90deg, var(--bh-a) 0 70%, var(--bh-b) 70% 100%)`.
I e-post räknas `--bh-soft` och `--bh-line` ut som fasta hexvärden (`mixHex`) och toppstrecket byggs av två celler, eftersom e-postklienter saknar `color-mix`.

Sajtens egna tokens används bara i de delar som sajten äger: handlingsraden (`bg-card`, `border-border`, `text-muted-foreground`, `text-accent`, primärknappen) och verifieringsmärket.

## 3. Typografi och rubrikhierarki

Typsnitt: Sora för partnernamnet, Manrope för allt annat. De laddas av sidan (`PB_FONT_HREF`, vikterna 400 till 700).

| Element | Typsnitt | Mobil | Från 640 px | Vikt | Radhöjd |
|---|---|---|---|---|---|
| Partnernamn (`h1` i inledningen) | Sora | 20 px | 24 px | 600 | 1,25 / 32 px |
| Produktområde under namnet | Sora | 14 px | 14 px | 500, 80 % opacitet | |
| "Microsoft Dynamics 365-partner" | Manrope | 12 px | 12 px | 400 | |
| Huvudbudskap | Manrope | 24 px | 28 px | 600 | 1,25 / 1,2 |
| Ingress | Manrope | 16 px | 16 px | 400 | 1,625 |
| Applikationstaggar | Manrope | 12 px | 12 px | 500 | |
| Särskiljande punkter | Manrope | 14 px | 14 px | 500 | |
| Källrad | Manrope | 12 px | 12 px | 400 | |

Partnernamnet är sidans enda `h1` i inledningen. Huvudbudskapet är ett stycke, inte en rubrik. I kortet är namnet `h3` (kan väljas), i jämförelsen kolumnrubrik.
Varumärkes- och produktnamn radbryts aldrig (`nowrapBrand`): Microsoft Dynamics 365, Business Central och de övriga produktnamnen hålls ihop.

## 4. Mått, marginaler och proportioner (inledningen)

- Innehållsbredd: `max-w-6xl` (72 rem) med 20 px sidmarginal, 32 px från 640 px.
- Textkolumn: högst 46 rem när bild finns, annars högst 48 rem.
- Vertikal luft: 24 px, 28 px från 640 px.
- Avstånd i ordning: logotyprad, 16 px, huvudbudskap, 8 px, ingress, 16 px, märke och taggar, 16 px, avdelarlinje, 16 px, punkter, 8 px, källrad.
- Uppmätt höjd hos NAB Solutions: 456 px vid 820 till 1440 px bredd, 608 px vid 390 px. Höjden följer innehållet; ingen fast höjd.
- Taggar: helt rundade, 1 px kant, 10 px sidfyllnad, 4 px höjdfyllnad, ikon 14 px, 6 px mellan taggarna.
- Punkter: rund markör 6 px i primärfärgen, 8 px till texten, 24 px mellan punkterna. Från 1280 px ligger punkterna på en rad utan radbrytning.

## 5. Logotyp

- Med platta (standard): 56 px hög, vit bakgrund (`bg-white`) eller nästan svart (`bg-neutral-900`) när logotypen är gjord för mörk bakgrund (`logo_dark_bg`), 6 px fyllnad, 6 px hörnradie, lätt skugga. Logotypen ryms inom 104 px bredd på mobil och 160 px från 640 px. Uppmätt hos NAB: 104 × 44 px på mobil, 160 × 44 px i övrigt.
- Utan platta (fri logotyp med genomskinlig bakgrund): 64 px hög, direkt på bakgrundsfärgen.
- Placering: profilinledningen har logotypen till vänster; kortet har namnet till vänster och logotypen till höger.
- I kortet är plattan 44 px hög, i jämförelsen 40 px, i månadsbrevet 40 px (52 px utan platta).
- Logotypen hämtas nedskalad (`optimizedLogo`, 480 px i inledningen, 320 px i kort och jämförelse). SVG lämnas orörd.

## 6. Bild, beskärning och gradienter

- Inledningen: bilden visas bara från 1024 px, i ytans högra 42 % och i hela höjden. `object-fit: cover`, med partnerns egen `object-position` (NAB: `60% 45%`).
- Toning mot texten: `linear-gradient(90deg, var(--bh-bg) 0%, color-mix(in srgb, var(--bh-bg) 55%, transparent) 24%, transparent 58%)`.
- Under 1024 px visas ingen bild; ytan är enfärgad.
- Kortet: bilden ligger överst, 128 px hög (144 px från 640 px), och tonar nedåt med samma färgsteg: `linear-gradient(180deg, transparent 42%, color-mix(in srgb, var(--bh-bg) 55%, transparent) 76%, var(--bh-bg) 100%)`.
- Illustrationer märks alltid "Illustrationsbild": 11 px text på halvgenomskinlig mörk platta, nere till höger i inledningen och uppe till höger i kortet.
- Jämförelsen har ingen bild. Månadsbrevet visar bild bara när det finns en JPG eller PNG, eftersom WebP inte visas i alla e-postprogram.

## 7. Applikationstaggar och verifiering

- Taggarna visar partnerns registrerade Dynamics 365-applikationer med Microsofts produktikoner, i partnerns egen ordning. Tillägg inom parentes i namnet utelämnas.
- Verifieringsmärket är sajtens eget och oförändrat (`InformationStatusBadge`, "Verifierad partner"). Det ligger före taggarna på en vit, helt rundad platta och visas bara när partnerns uppgifter är granskade med datum.
- Verifiering, Premium och varumärkesdata är tre separata egenskaper. Ingen av dem får härledas ur en annan, och ingen av dem påverkar ordning eller matchning.

## 8. Handlingsraden

Handlingsraden hör till sajten, inte till partnern, och ser likadan ut för alla partner: ljus yta (`bg-card`) med linje i underkant, samma innehållsbredd som inledningen, 12 px luft uppåt och nedåt, 8 px mellan knapparna.

På d365.se, från vänster: Spara i Min plan (primärknapp), Kontakta partner (kantad), Jämför partner (kantad) och till höger frågan "Osäker på om partnern passar er?" (från 1280 px) med knappen "Få hjälp att välja partner" i sekundärfärgen. Under 1024 px visas bara Jämför partner och hjälpknappen i raden; spara och kontakt ligger då i sajtens fasta knapprad längst ned.

De andra sajterna behåller radens utformning men väljer sina egna handlingar.

## 9. Responsiva brytpunkter

| Bredd | Förändring |
|---|---|
| under 640 px | Namn 20 px, huvudbudskap 24 px, logotyp högst 104 px bred, punkterna staplas |
| 640 px | Namn 24 px, huvudbudskap 28 px, logotyp högst 160 px, 32 px sidmarginal |
| 768 px | Jämförelsen byter från en partner i taget till tabell |
| 1024 px | Bilden visas i högra 42 %, spara och kontakt flyttar upp i handlingsraden |
| 1280 px | Punkterna på en rad, hjälpfrågan visas i handlingsraden |

## 10. Reservdesign

1. Saknar partnern färger, eller är en färg inte ett giltigt hexvärde, används d365.se:s reservyta: bakgrund `#0f172a`, primär `#d64a1f`, sekundär `#007c68`, mörkt uttryck. Samma på alla tre sajter.
2. Saknas bild visas ingen bildyta; texten får hela bredden.
3. Saknas logotyp visas bara namnet.
4. Saknas redaktionell rubrik används partnerns egen positionering, och partnerns egna punkter med källraden "Det här särskiljer oss, enligt partnern".
5. Redaktionell text som inte längre stöds av partnerns registrerade uppgifter visas inte (`guardHeroCopy`); rubriken ersätts då av en neutral rad om registrerade produktområden.
6. Saknas produktspecifik text eller bild används partnerns allmänna. Saknas språkversion används svenska.
7. Högst tre punkter visas. Delar utan innehåll ritas inte, så det blir aldrig tomma ytor.

## 11. Gemensam varumärkesmodell

Typen `PartnerBrand` i `src/components/partner-brand/types.ts`, version 1.0. Modellen återanvänder befintliga fält; inga nya fält är skapade.

| Modellens fält | Befintlig källa på d365.se |
|---|---|
| `partnerId`, `slug`, `name` | `partners.id`, `partners.slug`, `partners.name` |
| `displayName` | temats `compact.name`, annars namnet utan "AB" (`brandName`) |
| `logo.url`, `logo.onDark` | `partners.logo_url`, `partners.logo_dark_bg` |
| `logo.plainUrl` | temats `compact.logo` (fri logotyp, finns för B3 Elevate) |
| `colors` (bakgrund, primär, sekundär, uttryck) | `PARTNER_BRAND_THEMES` i `src/data/partnerBrandThemePrototype.ts` |
| `image` (adress, bildtext, position) | temats `compact.image` |
| `productImages` | finns inte i dag; beslutet 2026-12-07 var en bild per partner i inledningen |
| `copy` (rubrik, ingress, punkter) | temats `compact`, annars `positioning_statement` och `key_differentiators` |
| `productCopy` | finns inte i dag som egna rubriker; produktsidor visar produktområdet under namnet |
| `applications` | `partners.applications` med ikoner ur `d365ProductBranding.ts` |
| `status.verified`, `status.verifiedAt` | `information_status` och `information_verified_at` (`hasDatedVerification`) |
| `status.premium` | `partners.is_featured` |
| `sources` | temats kommentarer och `key_differentiators_source` |
| `locales` | finns inte på d365.se; d365guide.com har `partner_translations` per språk |

Bekräftelsestatus i dag: logotyper kommer från partnern. Färgerna är avlästa från partnernas webbplatser och inte bekräftade. Rubrik, ingress och punkter är sammanställda av d365.se och inte bekräftade, vilket källraden säger. Bilderna är illustrationer framtagna av d365.se.

`d365PartnerBrand(partner)` i `src/lib/partnerBrandModel.ts` bygger modellen för en publicerad partner och använder bara teman som är aktiverade för publicerade profiler (`ACTIVE_PROFILES`). `resolvePartnerBrand` väljer sedan text och bild för produktområde och språk och lägger på reservdesignen.

Läget 2026-12-08: 21 publicerade partner, varav 19 har eget tema och 2 (Caridea IT, Cepheo) visas med reservdesignen.

## 12. Synkronisering med de andra sajterna

Så fungerar det i dag:

- businesscentral.se läser d365.se:s publika vyer på servern (`partners_public`, `bc_partners_v1`) med den publika nyckeln. Sajten har redan Sora och Manrope och samma knapp- och färgtokens. Den byggs med TanStack Start, React 19 och Tailwind 4.
- d365guide.com har en egen databas med egna partnerrader och översättningar (`partner_translations`). Den byggs med React Router och Tailwind 3 och har andra typsnitt (Inter, Playfair Display).

Varumärkesdatan (färger, bild, redaktionell text) ligger i d365.se:s kod, inte i databasen. Den följer därför inte med i dagens vyer.

Föreslagen utökning, inte genomförd: d365.se publicerar en skrivskyddad fil `partner-brand/v1.json` som byggs ur samma kod som profilerna, i formatet `PartnerBrand` version 1.0 och med hela bildadresser. Filen innehåller bara det som redan visas publikt på profilerna: inga kontaktuppgifter, inga avtal, ingen statistik. businesscentral.se hämtar den på servern bredvid `bc_partners_v1`; d365guide.com matchar på `slug`. Faller hämtningen visas reservdesignen. En ögonblicksbild i samma format följer med överföringspaketet för test.

## 13. Kräver separat godkännande

1. Publicera varumärkesdatan för de andra sajterna (filen ovan, eller en ny publik vy om datan först flyttas till databasen).
2. Partnerlistorna godkändes av Thomas 2026-12-09 och använder PartnerBrandCard opening via PremiumPartnerCard. Jämförelsen kräver fortfarande separat godkännande.
3. Lägga partnerblocket i månadsbrevet. Brevets partneravsnitt kommer i dag färdiga från CRM; blocket behöver dessutom JPG- eller PNG-versioner av partnerbilderna.
4. Införandet i businesscentral.se och d365guide.com, som görs i respektive projekt med överföringspaketet.
5. Typsnitt på d365guide.com: varumärkesytorna behöver Sora och Manrope, som sajten inte laddar i dag.
6. Låta partnerna bekräfta färger och texter, så att källraden kan ändras från redaktionell till partnerbekräftad.

## 14. Oförändrat

Ranking, matchning, priser, avtal, verifieringsregler, CRM-integrationer och besöksmätning är inte berörda. Publicerade Premiumprofiler ser likadana ut: inledning, handlingsrad och hela första skärmen hos NAB Solutions är jämförda bild för bild före och efter i fyra bredder (1440, 1280, 820 och 390 px) utan någon skillnad.
