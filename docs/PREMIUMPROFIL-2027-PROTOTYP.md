# Premiumprofil 2027, steg 2: visuell prototyp

Datum: 2026-12-07. Status: designen godkänd av Thomas 2026-12-07 ("följ prototypen") och införd på de publicerade Premiumprofilerna (`/partner/:slug/`). Förhandsvisningens adresser leder nu till den publicerade profilen. Texten nedan beskriver prototypen som den såg ut vid godkännandet.

## 1. Prototyperna

Förhandsvisningen ligger på `/forhandsvisning/premiumprofil/` och använder partnernas publicerade uppgifter. Sidorna är märkta noindex, finns inte i sitemap och förrenderas inte.

| Partner | Adress | Kontrollerat |
| :-- | :-- | :-- |
| Fellowmind | `/forhandsvisning/premiumprofil/fellowmind/` | Tre produktområden. Kontaktperson, kundcase, branscher och erbjudande byts vid produktbyte. Namn, logotyp och positionering ligger kvar. |
| 4PS Sweden | `/forhandsvisning/premiumprofil/4ps-sweden/` | Ingen produktväxlare. Egen branschlösning visas först. Bygg, Entreprenad & Installation framgår. INSIDE-intervjun och artikeln visas. |
| B3 Elevate | `/forhandsvisning/premiumprofil/b3-elevate/` | CRM-erbjudandet först. Avsnittet om kundcase visas inte och numreringen fortsätter utan lucka. AI-profilen visas. Daniel Cato med foto. |
| Bisqo | `/forhandsvisning/premiumprofil/bisqo/` | Ingen produktväxlare. Erbjudande och leveransmodell kommer först. Inga prisbelopp visas. |
| adbriq, Columbus, Vivicta | samma adress med partnerns namn | Samma mall, inga särskilda sidmallar. Öppnas utan fel. Inte granskade visuellt i detalj. |
| BE-terna (Grundprofil) | `/basic/be-terna/` | Befintlig sida, oförändrad. |

Kontrollerat på dator (1280 px) och mobil (390 px). Ingen sida är bredare än skärmen.

## 2. Uppbyggnad

1. Vilka är partnern? Logotyp, namn, positionering, verifiering, produktområden och upp till tre särskiljande egenskaper. Panel till höger med Kontakta partner, Spara i Min plan, Jämför partner och rådgivning. På mobil ligger Kontakta och Spara i en rad längst ned.
2. Passar partnern vårt företag? En mening, sedan typiska kunder, omsättning, branscher, vanliga uppdrag, geografi och kontor.
3. Vad har partnern åstadkommit? Kundcase med länk skilda från namngivna referenser. Visas inte utan underlag.
4. Vad kan partnern hjälpa oss med? Moduler i en ordning som följer partnerns erbjudande, därefter kontaktperson, INSIDE, Partnernytt och artiklar.
5. Vad bör vi tänka på? d365.se:s analys på avvikande bakgrund: när partnern är relevant, när andra alternativ bör övervägas, frågor inför beslutet, källstatus och rådgivning med Thomas porträtt.
6. Hur går vi vidare? Fyra steg. Primärt steg: spara, kontakt när partnern redan är sparad, jämför när minst två partner är sparade.

Produktväxlaren visas bara vid två eller fler produktområden och fäster under menyn.

## 3. Återanvända komponenter

| Komponent eller funktion | Används till |
| :-- | :-- |
| `usePartner` | Publik partnerdata, samma källa som den publicerade profilen |
| `buildTabData`, `getAvailableTabs`, `getIndustryPitchesForTab`, `TAB_META` (PartnerProductTabs) | Uppgifter per produktområde |
| `mainContact`, `ContactPortrait`, `ProtectedContact` | Kontaktperson, foto eller initialruta, skyddad e-post och telefon |
| `InformationStatusBadge`, `hasDatedVerification` | Verifierad partner med datum |
| `targetSegment`, `premiumCustomerStory` (premiumCard) | Målgrupp i ord, redaktionellt kontrollerade kundberättelser |
| `AiProfilePublic` | AI, Copilot och agenter |
| `PartnerResoldIsvProducts` | Tilläggslösningar där leverantören angett partnern |
| `PartnerInsideEpisodes`, `PartnerProfileNewsSection`, `PartnerArticlesSection` | INSIDE, Partnernytt, artiklar |
| `AdvisoryOffer` | Rådgivning, befintligt formulärflöde |
| `useShortlist`, `useInquiry`, `/jamfor-partners/` | Min plan, partnerkontakt, jämförelse |
| Färger och typsnitt från `.partner-profile-premium` | Ljus yta, Sora och Manrope, orange huvudknapp |

## 4. Nya presentationsdelar

| Del | Fil | Uppgift |
| :-- | :-- | :-- |
| Förhandsvisningssida | `src/pages/PremiumProfilePreview.tsx` | Sidhuvud, avsnitt, moduler, produktväxlare, mobilrad |
| Presentationslager | `src/lib/premiumProfileView.ts` | Skiljer kundcase från referenser, bestämmer modulordning, väljer frågor och primärt nästa steg. Skriver ingenting. |

Sex regeltester i `src/lib/__tests__/premiumProfileView.test.ts`.

## 5. Datafält per del

| Del | Fält |
| :-- | :-- |
| Sidhuvud | `name`, `logo_url`, `logo_dark_bg`, `positioning_statement`, `information_status`, `information_verified_at`, `key_differentiators`, `key_differentiators_source`, produktområden ur `product_filters` och `applications` |
| Passar partnern | `product_filters[produkt]`: `companySize`, `revenue`, `industries`, `geography`, `deliveryProfile.typicalCustomers`, `deliveryProfile.typicalProjects`; `office_cities` |
| Kundcase och referenser | `product_filters[produkt].customerExamples`, `customerCaseLinks`; `customer_examples` bara när partnern har ett enda produktområde; `implementations_per_app` |
| Produktbredd | Första punkten i `keyPoints` per produktområde |
| Egen branschlösning | `industry_apps` för produktområdet |
| Erbjudande | `keyPoints`, `whyChoose`, `landingPageUrl`, `applications` |
| Leveransmodell | `deliveryProfile.deliveryModel`; för Business Central även `delivery_profile.methodology`, `bc_project_weeks_min/max`, `bc_project_cost_band` |
| Branschkompetens | `industries`, `industry_pitches` |
| Support och förvaltning | `deliveryProfile.managedServices`, `furtherDevelopment` |
| AI | `ai_profile`, `deliveryProfile.aiAutomation` |
| Kontaktperson | `product_filters[produkt].contactName/Email/Phone/PhotoUrl`, annars `contact_person`, `email`, `phone`, `contact_photo_url` |
| d365.se:s analys | `ai_summary`, `best_fit_for`, `not_a_fit`, `ai_summary_generated_at`, `updated_at`; frågorna är en fast redaktionell lista |

Regler: produktens uppgifter går först. Saknas en uppgift för produkten hämtas den inte från ett annat produktområde. Dubbletter tas bort i visningen utan att källdata ändras.

## 6. Datagap och förslag

1. Kundcase saknar utmaning, lösning, resultat, bransch och bild. Bara Fellowmind har redaktionella sammanfattningar. Förslag: egna fält per kundcase, ifyllda av partnern och granskade.
2. 4PS har en länk till sin kundsida men inga länkar per kund, så alla fem visas som referenser.
3. B3 Elevate saknar kundcase och referenser. Sidan visar då en fråga om referenser i analysen.
4. Certifieringar och utmärkelser (Inner Circle, Frontier Firm) finns bara i fritext och visas inte.
5. Paketerade erbjudanden saknar egna fält. Bisqos egen punkt "fast pris och fast scope" visas som partnerns beskrivning, utan belopp.
6. 4PS branschlösning heter "4PS" i fältet, och "4PS Construct" står i beskrivningen. Namnfältet bör rättas av partnern.
7. Projektlängd och kostnadsspann finns bara för Business Central.
8. Foton saknas för flera kontaktpersoner. Initialruta visas.
9. Videofältet är tomt för piloterna. INSIDE visas där en koppling finns.
10. Tio publicerade partner har tomt huvudfält för bransch. Prototypen läser branscher per produktområde och berörs inte.

## 7. Bekräftelse

- Ingen databasmigrering och inga ändrade uppgifter.
- Ingen spegling av produktdata till toppnivåfält. Den ändring som gjordes tidigare samma dag är borttagen.
- De publicerade profilernas avsnittsordning är återställd.
- Ingen ändring i filtrering, matchning, stadier, CRM-flöden, sitemap, förrendering eller `bc_partners_v1`.
- Nytt i koden utanför prototypen: två adresser för förhandsvisningen och fyra funktioner i PartnerProductTabs som gjorts åtkomliga utan ändrat beteende.
- Grundprofilerna är orörda.

## 8. Att ta ställning till

1. Kontaktperson: identiteten överst är stabil och produktens kontaktperson visas i avsnitt 4. Det förenar instruktionen med önskemålet att personen överst inte ska bytas.
2. Färg: prototypen är ljus enligt instruktionen. Dagens publicerade profil har mörkblå inledning (beslut 2026-12-04).
3. Frågorna i d365.se:s analys är nya redaktionella texter och behöver godkännas.

## Tillägg 2026-12-07: varumärkesanpassad inledning (Partner Brand Theme)

Status: förhandsvisning, inte godkänd för publicerade profiler. Adress: `/forhandsvisning/premiumprofil/` (översikt) och `/forhandsvisning/premiumprofil/<partner>/`. Noindex, inte i sitemap, förrenderas inte.

| Partner | Förvald variant | Bakgrund | Primär | Sekundär |
| :-- | :-- | :-- | :-- | :-- |
| Fellowmind | Människor | #063f31 | #f05027 | #c514b4 |
| 4PS Sweden | Branschbild | #2f3344 | #00bee1 | #ed7520 |
| B3 Elevate | Människor | #14004d | #0ccccc | #ff4f94 |
| adbriq | Branschbild | #132032 | #f07d18 | #9aafb4 |
| Columbus | Varumärke | #0e3a5e | #f58220 | #389f9e |
| Vivicta | Varumärke | #00472e | #41f0aa | #b3f9dd |
| Bisqo | Varumärke (ljus) | #fffdfa | #008eaa | #f9c55f |

Färgerna är avlästa ur partnernas publika webbplatser 2026-12-07 och inte bekräftade av partnerna. De fyra bilderna är genererade exempel, inte partnernas material.

Delar: `src/components/partner/PartnerBrandHero.tsx` (en komponent, tre varianter), `src/data/partnerBrandThemePrototype.ts` (tillfälliga inställningar), `src/pages/PremiumBrandPreview.tsx` (översikt, variantväxlare). `PremiumProfile` tar `brandTheme` endast från förhandsvisningen; utan värde visas standardinledningen, så publicerade profiler är oförändrade.

Partnern påverkar: logotyp, färger, bakgrund, ljust eller mörkt uttryck, bild och bildplacering. Positionering och särskiljande egenskaper läses ur befintliga fält. d365.se styr: meny, typsnitt, ordning, Kontakta partner (orange huvudknapp), Spara i Min plan, Jämför partner, verifieringsmärket, rådgivning och allt nedanför inledningen.

Återstår före införande: Thomas godkännande, partnernas bekräftade färger och godkända bilder, beslut om var inställningarna ska lagras (kräver nya fält) och kontrastkontroll per partnerfärg.
