# Partnerkort 2027, slutkontroll 2026-12-09

Thomas prioritering: partnerkort först, därefter publicering tillsammans med redan färdiga ISV-funktioner.

## Genomfört
- Premiumkortens inledning återanvänder PartnerBrandCard, d365PartnerBrand och de teman som redan är godkända på respektive profil.
- Namn till vänster, samma logotyp och bild som profilen, leverantörens färger och tonad bildövergång. Illustrationer märks.
- Partner utan tema har mörk reservinledning. Grundprofilernas ljusa presentation är oförändrad.
- Uppgifter, produktflikar, kontaktfönster, kortlista, profiladresser och befintliga klickhändelser bevaras.
- Inledningen använder inte profilens övergripande kompetenscopy. Kortets sakuppgifter följer fortfarande valt produktområde utan ny sammanslagning.
- Produkt- och branschsidor med IndustryVerifiedPartnerCard är oförändrade. Ingen ändring av filter, urval, ordning, verifiering, partnerdata, CRM eller Min plans modell.
- Jämförelse- och månadsbrevskomponenterna är fortsatt separata från utrullningen.

## Kontroller
- 21 tester godkända: partnerBrand, premiumCard, isvSolutionCard och PartnerCardHeader.
- Chromium 1440 och 390 px: partnersökning med Business Central, NAB Solutions inledning, befintlig ljus Grundprofil och verkliga Premiumreservkort (Cepheo/Caridea IT).
- Produktbyte till Sälj & Marknad, kontaktfönstret öppnas med rätt produkt. Ingen förfrågan skickad.
- Kortlistsparande bekräftat i gränssnittet, profilknappen öppnar NAB Solutions Business Central-adress.
- Inga trasiga bilder i kontrollerat NAB-kort, inga sidfel eller horisontellt breddspill.
- Förhandsvisningen av reservdesignen fungerar även fortsättningsvis.
- Automatisk byggkontroll godkänd. Förnyad grundläggande säkerhetsskanning utan fynd; ingen ny djup kodanalys utförd.

## Avgränsningar
Safari, fysiska telefoner och skärmläsare har inte provats. ISV-bild/video-funktionen har befintliga godkända tester men ingen verklig leverantörsuppladdning eller inskickning har skapats vid denna publicering.

## Publicering
Publicering begärd och skarp visning bekräftad 2026-12-09. Partnersökningen med Business Central visar 13 varumärkeskort och två reservkort. NAB Solutions bild och logotyp laddas korrekt och profillänken öppnar /partner/nab-solutions/business-central/. ISV-leverantörssidorna visar två temakort för Truvio, två för XMReality och ett för 4PS. Tidigare färdigställd bild/video-visning ingår i samma publicerade version; inga testbilder eller videolänkar har lagts i registret.