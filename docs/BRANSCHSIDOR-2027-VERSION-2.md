# Branschsidor 2027, version 2: etapp A och B

Datum: 2026-12-08. Underlag: "D365.SE – BRANSCHSIDOR 2027, Version 2".
Förhandsvisning: `/forhandsvisning/bransch-livsmedel/` (noindex, utanför sajtkartan). Inget är publicerat.

Bedömningarna är märkta: **[T]** provat i webbläsare eller mot databasen, **[K]** bedömt genom att läsa koden, **[E]** ej verifierat.

## 1. Vad som ändrats i piloten (etapp A)

| Block | Förändring |
|---|---|
| Inledningen | Rubriken är bara branschens namn. Frågan "Vilken Dynamics 365-lösning och partner passar er verksamhet?" är borttagen. Ny ingress enligt underlaget. Knappen heter "Hitta 4 partners inom branschen" (antalet är dynamiskt). |
| Bildmärkning | "AI-genererad illustrationsbild" i bildens hörn. |
| Branschens förutsättningar | Ny rubrik "Vad behöver er verksamhet kunna hantera?" med de tre första utmaningarna. Siffrorna 01 till 03 är borttagna eftersom korten inte är en rangordning. |
| Affärsprocesser | Sammanslaget med blocket ovan som "Fördjupning i branschens affärsprocesser (7)". Alla sju processer finns kvar i sidans HTML och öppnas med ett klick eller via länken i inledningen. |
| "Vilka Dynamics 365-lösningar passar?" | Borttaget som eget avsnitt. |
| Nytt: "Vilket är ert nästa steg?" | Två vägval: Behovsguiden (`/kom-igang/`) och partnerlistan på samma sida. Inga nya flöden. |
| Texterna om de fyra applikationerna | Bevarade oförändrade i fördjupningen under "Så används Dynamics 365-applikationer i branschen", med en inledande mening om att relevansen beror på behoven, inte branschen. |
| Tilltal | "du" är bytt mot "ni" i den text som bara finns i piloten. |

Oförändrat i piloten: fördjupningen om branschen, fler risker, tilläggslösningar, vanliga frågor, "Affärssystem för livsmedel och processindustri", partnerlistan med filter, andra branscher, rådgivning, källor.

Förifyllnad: branschen följer redan med till Behovsguiden. Branschsidan sparar besökt bransch i besökarens anonyma underlag och guiden läser den därifrån. **[T]** att branschen sparas, **[K]** att guiden läser den.

## 2. Överlappning som finns kvar (förslag, inte genomfört)

- "Affärssystem för livsmedel och processindustri" upprepar delar av utmaningarna (batch, spårbarhet, standarder) och innehåller en produktbedömning ("Finance & Supply Chain Management har funktioner för processtillverkning…"). Förslag: lägg avsnittet som en fördjupning och behåll texten, eftersom den är sakligt motiverad och bär sökord.
- Sidans avslutning har fem block efter partnerlistan (aktuellt, relaterat, rådgivning, kortlista, nästa steg). Det hör till det separata projektet CTA och sidavslut.
- Remsan "Svårt att välja? Vi föreslår upp till tre partners…" ligger direkt efter fördjupningen och överlappar det nya vägvalet.

## 3. AI-märkning i branschöversikten

Förslaget finns redan i förhandsvisningen av `/branscher/` sedan i förmiddags: symbolen är borta och under korten står "Branschbilderna är AI-genererade illustrationer av typiska verksamhetsmiljöer." samt en egen rad om AI-assisterat innehåll.

**Observera:** ändringen ligger i den ordinarie sidan, inte i en separat förhandsvisning. Den syns inte på d365.se idag, men följer med nästa publicering. Version 2 säger att den publicerade översikten inte ska ändras ännu.

Ursprung: alla 21 bilder i översikten skapades med bildgenerering enligt projektets historik. **[K]**

Påståendet "redaktionellt granskat, partneruppgifter manuellt kvalitetssäkrade" står på både den publicerade branschsidan och i piloten. Vilka kontroller som faktiskt gjorts per bransch kan inte utläsas ur systemet. **[E]**

## 4. Min plan: vad som finns idag (etapp B)

Allt sparas i besökarens webbläsare. Med konto speglas samma uppgifter till kontot.

| Uppgift | Finns | Var och hur |
|---|---|---|
| Vald produkt | Ja, en | "Besökarens val" (`buyer_context.product`). Sätts av Behovsguiden när resultatet pekar på exakt en produkt, och av produktval i verktyg. |
| Produkter under utvärdering (flera) | Delvis | Sparade lösningar och kalkyler i planen har produkt, men det finns inget fält för "utvärderas". |
| Befintliga Dynamics 365-applikationer | Delvis | Nuvarande system finns i underlaget (`current_erp`). Ingen lista över appar som redan används. |
| Bransch | Ja | Underlaget (`company.industry`) och besökarens val. |
| Antal anställda | Ja | Besökarens val (`size`) och underlaget. |
| Omsättning | Nej som eget fält i besökarens val | Finns bara där ett verktyg frågat. |
| Geografiska krav | Nej | Bara som filter i partnersökningen under besöket. |
| Verksamhetsbehov | Ja | Planens prioriteringar och Behovsguidens svar. |
| Köpsituation | Ja | Planens huvudområde och läge. |
| Befintliga system | Ja | Underlaget. |
| Sparade partners | Ja | Kortlistan (högst tre). |
| Kalkyler och underlag | Ja | Sparade kalkyler i planen. |

Återanvändning idag **[K]**: Behovsguiden, kravspecifikationerna och kalkylerna läser bransch och storlek. Planens länk till partnersökningen skickar med produkt och bransch. Branschsidan läser ingenting från planen.

Iakttagelser inför en gemensam arkitektur:

1. **Ett besök skrivs som ett val.** Branschsidan sparar besökt bransch i underlaget utan att besökaren valt något. Det krockar med principen att besöksbeteende inte ska tolkas som uttryckliga val. Samma sak gör förifyllnaden till Behovsguiden möjlig, så det bör avgöras medvetet.
2. **Vald produkt skiljer inte på "vald", "utvärderas" och "används redan".** Att förifylla Business Central i branschsidans filter går tekniskt redan nu, men utan den skillnaden skulle en befintlig Business Central-kund behandlas som en som söker Business Central.
3. **Omsättning och geografi saknas** i det som följer med mellan sidor.
4. Förifyllnad på branschsidan kan göras utan ny datamodell för produkt, bransch och antal anställda. Skillnaden vald/utvärderas/används kräver ett nytt fält i planen.

Inget av detta är byggt.

## 5. Produktvisa partneruppgifter

Källan är partnerns egna uppgifter per produktområde (Business Central, Finance & SCM, Sales, Service). **[T]** mot registret 2026-12-08:

| Produktområde | Partner | Med bransch | Med antal anställda | Med omsättning | Med geografi |
|---|---|---|---|---|---|
| Business Central | 15 | 15 | 13 | 13 | 13 |
| Sales | 10 | 10 | 9 | 9 | 10 |
| Service | 8 | 7 | 7 | 7 | 8 |
| Finance & SCM | 7 | 7 | 4 | 4 | 5 |

- 22 publicerade partner. 10 har flera produktområden. Av dem har 7 olika branscher per område, 4 olika storleksintervall och 3 olika omsättningsintervall. Produktvis hantering behövs alltså i praktiken.
- Branschsidans urval **[K]**: när storlek, omsättning eller geografi väljs måste samma produktområde uppfylla både bransch och filter. Uppgifter från olika produkter kombineras inte.
- Livsmedel & Processindustri **[T]**: 4 partner (Cepheo, Columbus, Inbiz, Sirocco Group). Cepheo saknar storlek och omsättning för alla tre områden och faller därför bort så fort ett sådant filter väljs.
- Datagap: Finance & SCM saknar storlek och omsättning för 3 av 7 partner.
- Motsägelser mellan redaktionell text och registrerade uppgifter fångas på Premiumprofilerna av den befintliga kontrollen. Branschsidornas partnerkort har ingen motsvarande kontroll. **[K]**
- Utan valt produktområde visar branschsidans kort uppgifter på partnernivå. Hur de ska hållas isär per produkt hör till etapp C.

## 6. Förslag på gemensam branschmall

Piloten är redan byggd som en mall: samma sida och samma två komponenter för alla branscher, med en liten inställning per bransch (bakgrundston, accentfärg, bild med ursprung, rubrik, ingress). Processer, utmaningar, frågor, tillägg och partner hämtas från befintliga källor. En ny bransch läggs till med en inställning, ingen ny kod.

Avsnitt utan innehåll visas inte. AI-exempel och kundcase visas inte i piloten eftersom verifierade kopplingar till bransch saknas.

## 7. Bildmaterial

- Bildbiblioteket har 77 stora bilder och minst två per bransch för alla 21 branscher. **[T]** antal, **[E]** kvalitet och beskärning per bild i den nya inledningen (bara Livsmedel är granskad).
- Översiktens 21 kortbilder är 128 px (två undantag) och duger inte som inledningsbild.
- Ursprunget behöver anges per bild innan märkning: biblioteket blandar genererade bilder med bilder som Thomas laddat upp (Grossist, Mode, Retail). De uppladdades ursprung är inte registrerat. **[E]**
- Ingen bild behöver genereras för att börja. Vilka som bör bytas kan avgöras först när varje bransch provats i mallen.

## 8. Teknisk verifiering

| Kontroll | Resultat |
|---|---|
| Dynamiskt partnerantal | **[T]** Knappen visar 4, samma fyra som registret ger |
| Partnerfiltrering | **[K]** Oförändrad kod; inte klickad igenom i denna omgång |
| Länk till Behovsguiden och partnerlistan | **[T]** |
| Processfördjupningen öppnas från inledningens länk | **[T]** |
| Indexerbart innehåll | **[T]** Alla sju processer, utmaningar och applikationstexter finns i sidan |
| Publicerad branschsida i förhandsvisningen | **[T]** Gammal rubrik och gammalt applikationsavsnitt kvar |
| d365.se | **[T]** Svarar med gammal rubrik; förhandsvisningen finns inte i sajtkartan |
| Dator 1440 och mobil 390 | **[T]** Inget utanför skärmbredden, inga körfel |
| Noindex | **[T]** |
| Mätspärr | **[T]** Inga mätanrop från förhandsvisningen; mätningen startar igen på nästa sida. Det enda anropet är sparandet av besökt bransch i det anonyma underlaget |
| Regeltester | **[T]** 2 397 av 2 399. De två som faller är de kända (Systemkollen i menyn, bilder för Konsulttjänster) |
| Tillgänglighet | **[K]** Rubrikordning h1, h2, h3, fördjupningen är ett inbyggt utfällbart element med tangentbordsstöd. Skärmläsare och kontrastmätning ej provade **[E]** |
| Fysisk mobil och Safari | **[E]** |

Bilder: `pilot-v2-dator-1440.png` och `pilot-v2-mobil-390.png` i Files-samlingen "Branschsidor 2027 pilot".
