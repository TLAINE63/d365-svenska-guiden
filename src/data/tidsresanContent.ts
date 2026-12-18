import img2006 from "@/assets/tidsresan/tidsresan-birgitta-2006.jpg.asset.json";
import imgIdag from "@/assets/tidsresan/tidsresan-birgitta-idag.jpg.asset.json";
import img2036 from "@/assets/tidsresan/tidsresan-birgitta-2036.jpg.asset.json";
import roger2006 from "@/assets/tidsresan/tidsresan-roger-2006.jpg.asset.json";
import rogerIdag from "@/assets/tidsresan/tidsresan-roger-idag.jpg.asset.json";
import roger2036 from "@/assets/tidsresan/tidsresan-roger-2036.jpg.asset.json";
import annika2006 from "@/assets/tidsresan/tidsresan-annika-2006.jpg.asset.json";
import annikaIdag from "@/assets/tidsresan/tidsresan-annika-idag.jpg.asset.json";
import annika2036 from "@/assets/tidsresan/tidsresan-annika-2036-pelargoner.png.asset.json";
import mats2006 from "@/assets/tidsresan/tidsresan-mats-2006.jpg.asset.json";
import matsIdag from "@/assets/tidsresan/tidsresan-mats-idag.png.asset.json";
import mats2036 from "@/assets/tidsresan/tidsresan-mats-2036.png.asset.json";
import carina2006 from "@/assets/tidsresan/tidsresan-carina-2006.jpg.asset.json";
import carinaIdag from "@/assets/tidsresan/tidsresan-carina-idag.jpg.asset.json";
import carina2036 from "@/assets/tidsresan/tidsresan-carina-2036.jpg.asset.json";

/** Tidsresan: delarnas innehåll per slug. Uppgifter om status, datum och titlar ligger i tidsresan.json. */
export interface TidsresanInterview {
  /** Datumraden i etiketten. "Fiktiv intervju, AI-genererad bild" läggs alltid till av sidan. */
  dateLabel: string;
  heading: string;
  image: { url: string; width: number; height: number; alt: string };
  caption: string;
  place: string;
  intro: string;
  qa: { q: string; a: string }[];
  verdict: string;
}

export type TidsresanBlock =
  | { type: "h2"; text: string }
  | { type: "h3"; text: string }
  | { type: "p"; text: string }
  /** Stycke som inleds med etiketten "Läget i <statusDate>:". */
  | { type: "status"; text: string }
  /** Faktaruta med rubriken "Läget i <statusDate>". */
  | { type: "statusBox"; items: string[] }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "quote"; text: string }
  | { type: "links"; items: { label: string; href: string }[] };

export interface TidsresanContent {
  /** Tre intervjuer i ordningen 2006, idag, 2036. Den mittersta bilden används på kort och vid delning. */
  interviews: [TidsresanInterview, TidsresanInterview, TidsresanInterview];
  /** Månad och år då uppgifterna senast kontrollerades. Ändras på ett ställe; "{statusDate}" i texten byts mot värdet. Krävs bara när delen använder status-block. */
  statusDate?: string;
  body: TidsresanBlock[];
}

const size = { width: 1600, height: 846 };
const rogerSize = { width: 1500, height: 892 };
const annikaSize = { width: 1500, height: 892 };

export const TIDSRESAN_CONTENT: Record<string, TidsresanContent> = {
  "vem-knappar-in-era-bestallningar": {
    interviews: [
      {
        dateLabel: "Torsdag 14 december 2006",
        heading: "Hon knappar in åttio beställningar om dagen",
        image: { url: img2006.url, ...size, alt: "Svartvitt foto av en kvinna med glasögon vid ett skrivbord med fax, tjock datorskärm och pappershögar. AI-genererad bild." },
        caption: "Birgittas skrivbord. Faxen arbetar dygnet runt. Det gör inte Birgitta.",
        place: "JÖNKÖPING.",
        intro: "Birgitta, 35, arbetar på orderkontoret hos en teknikgrossist.",
        qa: [
          { q: "Hur kommer beställningarna in?", a: "– På fax. Sedan ringer kunden och frågar om den kom fram." },
          { q: "Kan du läsa allt?", a: "– Nej. Men jag vet vad de brukar beställa." },
          { q: "Och vad gör du med dem?", a: "– Knappar in dem i datorn." },
          { q: "Vad händer om det blir fel?", a: "– Då ringer kunden. Det gör de ändå." },
          { q: "Men kunden har ju redan skrivit dem?", a: "– Ja." },
          { q: "Ska det vara så?", a: "– Vi får ett nytt system nästa år." },
          { q: "Blir det annorlunda då?", a: "– Nej, vi har bett att få det precis som nu." },
        ],
        verdict: "Systemet fungerar. Särskilt Birgitta.",
      },
      {
        dateLabel: "Idag",
        heading: "Hon knappar fortfarande in beställningarna",
        image: { url: imgIdag.url, ...size, alt: "Samma kvinna, tjugo år äldre, vid samma skrivbord med två platta skärmar, tangentbord och en vit kaffemugg. AI-genererad bild." },
        caption: "Samma skrivbord idag. Faxen står i förrådet.",
        place: "JÖNKÖPING.",
        intro: "Birgitta, 55, har fått ett nytt affärssystem.",
        qa: [
          { q: "Hur kommer beställningarna in?", a: "– På mejl. Sedan ringer kunden och frågar om det kom fram." },
          { q: "Och vem knappar in dem?", a: "– Jag." },
          { q: "Har inget blivit bättre?", a: "– Jo, jag har två skärmar. Mejlet på den ena och ordern på den andra." },
          { q: "Skulle inte det nya systemet ändra på det?", a: "– Nej, vi bad ju om att få det precis som det gamla." },
          { q: "Kan inte systemet läsa mejlen själv?", a: "– Jo, och föreslå en order." },
          { q: "Hur vet du det?", a: "– Säljaren visade det innan vi köpte systemet." },
          { q: "Varför gör det inte det?", a: "– Ingen har bett om det." },
        ],
        verdict: "Tekniken är från idag. Önskelistan är från 2006.",
      },
      {
        dateLabel: "Torsdag 11 december 2036",
        heading: "Hon har inte knappat in en order på sex år",
        image: { url: img2036.url, ...size, alt: "Samma kvinna, nu gråhårig, vid ett nästan tomt skrivbord. I den gamla faxen växer rosa pelargoner. AI-genererad bild." },
        caption: "Samma skrivbord. Faxen har fått nytt jobb som blomkruka.",
        place: "JÖNKÖPING.",
        intro: "Birgitta, 65, går i pension till våren.",
        qa: [
          { q: "Vem knappar in beställningarna nu?", a: "– Ingen. Kunden har ju redan skrivit dem." },
          { q: "Blir det aldrig fel?", a: "– Jo. Men nu är det kundens fel." },
          { q: "När kom ni på det?", a: "– 2006. Det tog ett tag att få igenom." },
          { q: "Ringer kunderna fortfarande?", a: "– Ja, för att fråga om den kom fram." },
          { q: "Vad gör du om dagarna?", a: "– Tar det ingen AI-agent förstår. ”Samma som sist, fast tvärtom.”" },
          { q: "Hur ofta händer det?", a: "– Varje fredag. Det är alltid samma kund." },
          { q: "Vad händer när du slutar?", a: "– De har bett att få en likadan." },
        ],
        verdict: "Hon hade rätt redan 2006.",
      },
    ],
    statusDate: "december 2026",
    body: [
      { type: "h2", text: "Vad går redan idag?" },
      { type: "p", text: "Systemet som kan läsa mejlen finns att köpa. I Dynamics 365 Business Central heter funktionen Sales Order Agent, och Microsoft listar den som allmänt tillgänglig. Jag har valt den som exempel för att den går att granska: Microsoft publicerar både vad den klarar och vad den inte klarar. Väljer ni ett annat system kan ni ställa samma frågor." },
      { type: "p", text: "Kunden skriver som vanligt, i löptext eller med en bifogad pdf eller bild. Agenten bevakar brevlådan, letar upp kunden, tolkar vilka artiklar som efterfrågas och skapar en offert. När kunden har godkänt görs offerten om till order. Det går också att ställa in så att ordern skapas direkt, utan att kunden först får en offert. Lagertillgången kan kontrolleras på vägen, men det är en inställning som någon måste slå på." },
      { type: "p", text: "Inget mejl går ut till kunden utan att en medarbetare har granskat och godkänt det. Det är inget ni kan välja bort. Birgitta behövs alltså, men till något annat än att knappa in det kunden redan har skrivit." },
      { type: "h2", text: "Det säljdemon kanske inte tar upp" },
      { type: "p", text: "Agenten byggs ut hela tiden, så be partnern visa hur det ser ut just nu. Här är frågorna och vad Microsofts egen dokumentation säger i {statusDate}." },
      { type: "h3", text: "Hur känner den igen kunden?" },
      { type: "p", text: "På avsändarens mejladress, och det är ett medvetet säkerhetsval. Saknas adressen på kontaktkortet, eller vidarebefordrar en säljare mejlet, får någon koppla rätt kund för hand." },
      { type: "h3", text: "Vad händer med pris och rabatt?" },
      { type: "p", text: "Agenten förhandlar inte. Priset kommer från affärssystemet, och önskemål om rabatt lämnas över till en människa." },
      { type: "h3", text: "Vad kostar det?" },
      { type: "p", text: "Agenten förbrukar Copilot Credits. Tar de slut stannar mejlhanteringen tills de har fyllts på. Be om en kalkyl för er ordervolym." },
      { type: "h3", text: "Klarar den era beställningar?" },
      { type: "statusBox", items: [
        "Högst 15 artikelrader per dokument.",
        "Bara artikelrader. Frakt och avgifter som egna rader får en medarbetare lägga till.",
        "Den kan ändra en offert, men inte en order som redan är skapad.",
        "Storlekar och färger (varianter): Microsofts sidor säger emot varandra.",
        "Bara mejl, inte EDI, portal eller telefon.",
      ] },
      { type: "p", text: "Gränserna flyttas. Lägg därför era tio längsta och rörigaste beställningar framför partnern och se vad som händer." },
      { type: "h3", text: "Förstår den svenska?" },
      { type: "status", text: "Microsofts sidor ger olika besked. Be om en demo med era egna mejl, på svenska och med kundernas egna förkortningar." },
      { type: "h2", text: "Hur kommer era beställningar in?" },
      { type: "p", text: "Mejl är bara en av vägarna. Stora kunder skickar ofta via EDI, andra beställer i en webbshop eller kundportal, och en del ringer. Enligt SCB sålde 31 procent av företagen med minst tio anställda via webben under 2025 och 11 procent via EDI. Tillsammans stod de kanalerna för 26 procent av omsättningen. I handeln, där både partihandel och detaljhandel ingår, sålde 57 procent av företagen via webb eller EDI och 18 procent via EDI." },
      { type: "p", text: "Resten kom in på andra sätt. SCB:s siffror gäller alla sorters företag och säger inte hur mycket som är mejl eller telefon. Så räkna själva: ta en vanlig vecka och dela upp era order efter hur de kom in. Är det få mejl är det här inte er viktigaste fråga. Och för stora kunder som beställer ofta är EDI troligen fortfarande ett bättre svar." },
      { type: "h2", text: "Ordning i registren först" },
      { type: "p", text: "Har ni prislistor i Excel och rabatter som bara säljaren känner till blir agenten snabb på att ta fram fel underlag. Den lägger inte heller upp nya kunder eller artiklar, utan arbetar bara med det som redan finns i systemet. Kontaktuppgifter, artiklar och priser kan ni börja städa i redan innan ni har valt system." },
      { type: "h2", text: "Så kan det se ut hos er" },
      { type: "p", text: "Ett räkneexempel med påhittade siffror. Säg att det kommer 60 beställningar om dagen på mejl och att det tar fyra minuter att knappa in en. Det är fyra timmars arbete om dagen." },
      { type: "p", text: "Låt systemet föreslå ordern i stället. Anta att 40 av förslagen stämmer och bara behöver en minuts granskning. De andra 20 får någon göra om för hand, och de tar lika lång tid som förut. Då blir det 40 minuter för de enkla och 80 minuter för de svåra: två timmar." },
      { type: "p", text: "Ni sparar alltså två timmar om dagen, inte fyra. Det är fortfarande mycket. Men kalkylen står och faller med hur många beställningar som hamnar i den andra högen, och det vet ni först när ni har provat med era egna. Dra också av vad agenten kostar att köra." },
      { type: "h2", text: "Skriv in det i kravspecifikationen" },
      { type: "p", text: "”Ingen har bett om det”, säger Birgitta. Det går att ändra på. I stället för att fråga hur man registrerar en order kan ni skriva så här:" },
      { type: "quote", text: "Beskriv vad som händer med en beställning som kommer på mejl, från att den tas emot till att ordern är bekräftad. Var behöver en människa ingripa?" },
      { type: "p", text: "Ställ sedan tre frågor till partnern:" },
      { type: "ol", items: [
        "Kan ni visa hur systemet hanterar tio av våra riktiga beställningar, även de röriga?",
        "Vad händer när det inte förstår? Vem får ärendet och var syns det?",
        "Vad kostar det per månad vid vår ordervolym?",
      ] },
      { type: "p", text: "Den första frågan är viktigast. Välj inte ut de tio snyggaste." },
      { type: "h2", text: "Thomas reflekterar" },
      { type: "p", text: "När den första intervjun utspelar sig arbetade jag själv med affärssystem på Microsoft. Att en dator nu kan läsa beställningen förvånar mig mindre än att så många fortfarande knappar in den." },
      { type: "h2", text: "Gå vidare" },
      { type: "links", items: [
        { label: "Gör en behovsanalys för affärssystem", href: "/ERPbehovsanalys/" },
        { label: "Hämta stöd till er kravspecifikation", href: "/kravspecifikation/" },
        { label: "Läs mer om Business Central", href: "/businesscentral/" },
      ] },
      { type: "h2", text: "Källor" },
      { type: "links", items: [
        { label: "Microsoft: Översikt över Sales Order Agent", href: "https://learn.microsoft.com/en-us/dynamics365/business-central/sales-order-agent" },
        { label: "Microsoft: Vanliga frågor om Sales Order Agent", href: "https://learn.microsoft.com/en-us/dynamics365/business-central/faqs-sales-order-taker-agent" },
        { label: "Microsoft: Inställning av Sales Order Agent", href: "https://learn.microsoft.com/en-us/dynamics365/business-central/sales-order-agent-setup" },
        { label: "Microsoft: Språk och länder för Copilot och agenter", href: "https://learn.microsoft.com/en-us/dynamics365/business-central/copilot-agents-region-language-availability" },
        { label: "SCB: It-användning i företag 2026", href: "https://www.scb.se/hitta-statistik/statistik-efter-amne/forskning-och-det-digitala-samhallet/det-digitala-samhallet/it-anvandning-i-foretag/pong/statistiknyhet/it-anvandning-i-foretag-2026" },
        { label: "SCB: Statistikdatabasen, e-handel per näringsgren (tabell TAB6995)", href: "https://www.statistikdatabasen.scb.se/pxweb/sv/ssd/START__NV__NV0116" },
      ] },
    ],
  },
  "vem-testar-era-anpassningar": {
    interviews: [
      {
        dateLabel: "Torsdag 30 november 2006",
        heading: "Han vet exakt var servern står",
        image: { url: roger2006.url, ...rogerSize, alt: "Svartvitt foto av en ung man i rutig skjorta bredvid ett serverrack fullt av kablar och en stor skrivare. AI-genererad bild." },
        caption: "Serverrummet. Där stod städvagnen förut.",
        place: "JÖNKÖPING.",
        intro: "Roger, 32, är it-chef på samma grossist som Birgitta på ordern.",
        qa: [
          { q: "Var står servern?", a: "– Här. Det är den som låter." },
          { q: "Vad händer om den stannar?", a: "– Då ringer de mig." },
          { q: "Har ni någon säkerhetskopia?", a: "– Ja. Den ligger på servern." },
          { q: "Och när du har semester?", a: "– Då ringer de mig." },
          { q: "Har ni anpassat systemet?", a: "– Lite. Det finns en lista." },
          { q: "Hur lång är den?", a: "– Den har ett eget skåp." },
          { q: "När uppgraderade ni affärssystemet senast?", a: "– 2001. Det gick bra, så vi har inte gjort om det." },
        ],
        verdict: "Allt är under kontroll. Kontrollen heter Roger.",
      },
      {
        dateLabel: "Idag",
        heading: "Han har ingen aning om var servern står",
        image: { url: rogerIdag.url, ...rogerSize, alt: "Samma man, tjugo år äldre, i samma rum. I racket står kartonger, en julbock och julpynt. Skrivaren är kvar. AI-genererad bild." },
        caption: "Samma rum idag. Servern har flyttat ut och julbocken in.",
        place: "JÖNKÖPING.",
        intro: "Roger, 52, har tömt serverrummet.",
        qa: [
          { q: "Var står servern?", a: "– Ingen aning." },
          { q: "Oroar det dig?", a: "– Mindre än när jag visste." },
          { q: "När uppgraderar ni affärssystemet?", a: "– Två gånger om året. Vi får välja dag." },
          { q: "Och alla era anpassningar?", a: "– De följde med. Vi ville ju ha det precis som förut." },
          { q: "Hur många är det?", a: "– Fyrtiosju. Vi vet vad trettio av dem gör." },
          { q: "Och de andra?", a: "– Dem vågar ingen röra." },
          { q: "Vad händer med dem vid nästa uppdatering?", a: "– Det får vi veta i april." },
        ],
        verdict: "Servern är borta. Anpassningarna är kvar.",
      },
      {
        dateLabel: "Torsdag 4 december 2036",
        heading: "Han är chef över elva som aldrig går hem",
        image: { url: roger2036.url, ...rogerSize, alt: "Samma man, nu gråhårig, med en telefon mot örat. Racket är fullt av rosa pelargoner och skrivaren är kvar. AI-genererad bild." },
        caption: "Samma rum. Birgittas pelargoner trivs i racket.",
        place: "JÖNKÖPING.",
        intro: "Roger, 62, ansvarar för företagets AI-agenter.",
        qa: [
          { q: "Vad gör du om dagarna?", a: "– Bestämmer vad agenterna inte får göra." },
          { q: "Har de gjort det ändå?", a: "– En beställde fjorton pallar toner. Den hade förstått att skrivaren var viktig." },
          { q: "Vad sa du till den?", a: "– Att den inte får beställa toner. Nu beställer den papper." },
          { q: "Saknar du servern?", a: "– Ibland. Den gjorde aldrig något på eget initiativ." },
          { q: "Finns skrivaren kvar?", a: "– Skrivaren överlever oss alla." },
          { q: "Vad händer när du har semester?", a: "– Då ringer de mig." },
        ],
        verdict: "Kontrollen heter fortfarande Roger.",
      },
    ],
    statusDate: "december 2026",
    body: [
      { type: "h2", text: "Vad gäller idag?" },
      { type: "p", text: "Roger har rätt i att han slipper servern. Business Central som molntjänst får två större uppdateringar om året, i april och oktober, och mindre uppdateringar övriga månader. Ni väljer inte om, men till viss del när." },
      { type: "ul", items: [
        "I fem månader kan ni själva välja dag för den större uppdateringen.",
        "Sedan följer en månad då den inte längre går att skjuta upp.",
        "Därefter genomförs den. Anpassningar och tillägg som stoppar uppdateringen kan då avinstalleras automatiskt.",
      ] },
      { type: "p", text: "Uppgifterna i en avinstallerad anpassning raderas inte, och de går att få tillbaka när en fungerande version har installerats. Men Microsoft varnar själva för att viktiga uppgifter troligen inte registreras som de ska under tiden." },
      { type: "h2", text: "Det säljdemon kanske inte tar upp" },
      { type: "p", text: "Villkoren ändras, så be partnern visa vad som gäller just nu. Här är frågorna och vad Microsofts egen dokumentation säger i {statusDate}." },
      { type: "h3", text: "Vem ser till att anpassningarna fungerar?" },
      { type: "p", text: "Partnern ansvarar för att hålla sina anpassningar uppdaterade, enligt Microsoft. Vad det arbetet kostar er framgår av ert avtal med partnern, inte av Microsofts prislista." },
      { type: "h3", text: "Kan vi testa i förväg?" },
      { type: "p", text: "Ja, men Microsofts testmiljö med nästa version innehåller bara påhittade exempeldata. Fråga partnern när och hur ni kan testa med era egna." },
      { type: "h3", text: "Vad händer om uppdateringen misslyckas?" },
      { type: "p", text: "Då återställs den gamla versionen och ett nytt försök görs senare. Besked om felet skickas till de adresser som är inlagda i administrationen. Se till att någon läser dem, även i juli." },
      { type: "h3", text: "Hur lång tid har vi på oss?" },
      { type: "statusBox", items: [
        "Testmiljön med nästa version öppnar en månad före varje större uppdatering.",
        "Efter en misslyckad uppdatering görs ett nytt försök efter sju dagar.",
        "En anpassning som stoppar en kritisk säkerhetsuppdatering kan avinstalleras inom 14 dagar.",
      ] },
      { type: "h2", text: "Ta inte med er allt" },
      { type: "p", text: "”Vi ville ju ha det precis som förut”, säger Roger. Varje anpassning ni tar med ska fungera i april och oktober, år efter år. Gå igenom listan före bytet och be verksamheten förklara vad var och en gör. Vet ingen längre varför den finns kan den troligen stanna kvar." },
      { type: "p", text: "Anpassningar är inte fel. En grossist kan ha sådant som är värt att betala för varje år. Men då ska det vara ett val, och kostnaden ska vara känd." },
      { type: "h2", text: "Så kan det se ut hos er" },
      { type: "p", text: "Ett räkneexempel med påhittade siffror. Säg att ni tar med er alla Rogers 47 anpassningar och att varje tar en halvtimme att testa. Det blir drygt 23 timmar per uppdatering och 47 timmar om året. Då har ingen rättat något än." },
      { type: "p", text: "Gå i stället igenom listan före bytet. Kanske är det 15 som verkligen behövs, 15 som standardsystemet redan klarar och 17 som ingen kan förklara. Tar ni bara med de första 15 blir det 15 timmar om året." },
      { type: "p", text: "En del av testerna går säkert att automatisera, och några anpassningar tar längre tid än en halvtimme. Därför är det bättre att be partnern räkna på er lista än att lita på vår. Bestäm samtidigt vilka hos er som ska testa. Partnern kan se om en funktion startar, men bara ni vet om fakturan blev rätt. Och välj inte en uppdateringsdag mitt i månadsbokslutet." },
      { type: "h2", text: "Och agenterna?" },
      { type: "p", text: "Elva agenter på it-avdelningen är vår gissning om 2036. Men redan idag har AI-agenterna i Business Central egna behörigheter, ungefär som en användare. Det styr vad de kommer åt. Vem hos er som bestämmer det, och vem som märker om något blir fel, får ni lösa själva." },
      { type: "h2", text: "Skriv in det i kravspecifikationen" },
      { type: "quote", text: "Beskriv hur våra anpassningar testas inför varje större uppdatering: vem som gör det, när det sker, vad vi själva behöver göra och vad det kostar per år." },
      { type: "p", text: "Ställ sedan tre frågor till partnern:" },
      { type: "ol", items: [
        "Vilka av anpassningarna behöver vi första dagen, och vilka kan vänta?",
        "Vem får beskedet när en uppdatering misslyckas, och vad händer då?",
        "Vad betalade era kunder för de två senaste uppdateringarna?",
      ] },
      { type: "p", text: "Be om en referenskund och ställ den tredje frågan där också." },
      { type: "h2", text: "Thomas reflekterar" },
      { type: "p", text: "När jag började med affärssystem kördes de på en dator man kunde peka på. Få saknar nog serverrummet. Listan över anpassningar förtjänar däremot samma uppmärksamhet som servern en gång fick." },
      { type: "h2", text: "Gå vidare" },
      { type: "links", items: [
        { label: "Stöd till er kravspecifikation", href: "/kravspecifikation/" },
        { label: "Support och förvaltning av Dynamics 365", href: "/guider/dynamics-365-support-forvaltning/" },
        { label: "Läs mer om Business Central", href: "/businesscentral/" },
      ] },
      { type: "h2", text: "Källor" },
      { type: "links", items: [
        { label: "Microsoft: Större och mindre uppdateringar av Business Central", href: "https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/administration/update-rollout-timeline" },
        { label: "Microsoft: Underhåll av appar och anpassningar", href: "https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/developer/app-maintain" },
        { label: "Microsoft: Styrning av Copilot och agenter", href: "https://learn.microsoft.com/en-gb/dynamics365/business-central/enable-ai" },
      ] },
    ],
  },
  "stammer-ert-lagersaldo": {
    interviews: [
      {
        dateLabel: "Torsdag 28 december 2006",
        heading: "Hon har stängt i tre dagar för att räkna",
        image: { url: annika2006.url, ...annikaSize, alt: "Svartvitt foto av en ung kvinna i varselväst med skrivplatta på ett lager. Längst in står en pall inslagen i svart plast. AI-genererad bild." },
        caption: "Lagret. Pallen längst in stod där när Annika började.",
        place: "JÖNKÖPING.",
        intro: "Annika, 30, är lagerchef på samma grossist som Birgitta och Roger.",
        qa: [
          { q: "Stämmer saldot?", a: "– Idag gör det det." },
          { q: "Och i morgon?", a: "– Då öppnar vi." },
          { q: "Vem har räknat?", a: "– Alla. Även vd:n. Hans hyllor räknar vi om." },
          { q: "Vad gör ni med det som saknas?", a: "– Skriver av det. I mars brukar vi hitta det." },
          { q: "Hur vet säljarna vad som finns?", a: "– De ringer och frågar. Sedan säljer de det ändå." },
          { q: "Vad är det på pallen längst in?", a: "– Det vet ingen. Vi räknar den som en." },
        ],
        verdict: "Saldot stämmer. En dag om året.",
      },
      {
        dateLabel: "Idag",
        heading: "Hon stänger fortfarande i tre dagar",
        image: { url: annikaIdag.url, ...annikaSize, alt: "Samma kvinna, tjugo år äldre, med en handdator. Pallen i svart plast står kvar och har fått en vit streckkodsetikett. AI-genererad bild." },
        caption: "Samma lager idag. Pallen har fått en streckkod.",
        place: "JÖNKÖPING.",
        intro: "Annika, 50, har fått handdatorer på lagret.",
        qa: [
          { q: "Hur går inventeringen till?", a: "– Vi räknar i par. En räknar och en säger att det inte kan stämma." },
          { q: "Och om ni får olika svar?", a: "– Då räknar vi en gång till. Får vi ett tredje svar tar vi det i mitten." },
          { q: "Vad säger ekonomi om det?", a: "– De frågar varför det skiljer. Vi frågar varför de frågar." },
          { q: "Kan ni inte räkna lite i taget i stället?", a: "– Jo, systemet kan hålla reda på vad som ska räknas." },
          { q: "Varför gör ni inte det?", a: "– Vi bad om att få det precis som förut. Och vi får smörgåstårta." },
          { q: "Vad gör ni när saldot inte stämmer?", a: "– Letar på hyllan bredvid." },
          { q: "Vet ni vad det är på pallen längst in?", a: "– Nej, men nu vet vi exakt var den står." },
        ],
        verdict: "Allt är uppmärkt. En del är känt.",
      },
      {
        dateLabel: "Torsdag 18 december 2036",
        heading: "Hon har inte stängt för att räkna på sju år",
        image: { url: annika2036.url, width: 1536, height: 1024, alt: "Samma kvinna, nu gråhårig, med en kaffemugg. Rosa pelargoner står bredvid den öppnade svarta pallen med högar av gulnat papper. AI-genererad bild." },
        caption: "Samma lager. Pallen är öppnad, och en av Birgittas pelargoner har flyttat in.",
        place: "JÖNKÖPING.",
        intro: "Annika, 60, har ett lager som räknar sig självt.",
        qa: [
          { q: "Hur går det till?", a: "– Hyllorna väger, kamerorna tittar och jag dricker kaffe." },
          { q: "Stämmer saldot?", a: "– På allt utom toner. Där har vi fjorton pallar för mycket." },
          { q: "Vem har beställt dem?", a: "– Fråga Roger." },
          { q: "Vad gör ni i mellandagarna?", a: "– Är lediga. Smörgåstårtan har vi kvar." },
          { q: "Vad var det på pallen längst in?", a: "– Inventeringslistorna från 2006." },
          { q: "Och vad stod det på dem?", a: "– Att vi hade en pall för mycket." },
        ],
        verdict: "Nu stämmer saldot.",
      },
    ],
    statusDate: "december 2026",
    body: [
      { type: "h2", text: "Vad går redan idag?" },
      { type: "p", text: "Annika skulle kunna räkna lite i taget. I Business Central kan varje artikel få en räkneperiod, till exempel en gång i månaden eller en gång om året. Då går det att räkna de dyra och lättrörliga varorna ofta och resten mer sällan." },
      { type: "p", text: "Systemet tar fram en lista över vad som står på tur. Personalen räknar, fyller i vad som faktiskt finns och bokför skillnaden." },
      { type: "h2", text: "Det säljdemon kanske inte tar upp" },
      { type: "p", text: "Här är frågorna att ta med till partnern och vad Microsofts egen dokumentation säger i {statusDate}." },
      { type: "h3", text: "Kommer listan av sig själv?" },
      { type: "p", text: "Nej. Någon måste köra funktionen, och någon måste ha tid att räkna." },
      { type: "h3", text: "Kan saldot ändras medan vi räknar?" },
      { type: "p", text: "Ja. Microsoft beskriver räkning med utskrivna listor och varnar för att det kan ta flera dagar innan de kommer tillbaka. Under tiden fortsätter lagret att röra sig." },
      { type: "h3", text: "Vad händer om varan ligger på flera ställen?" },
      { type: "p", text: "Använder ni lagerplatser behöver artikeln räknas på alla lagerplatser där den ligger. Annars blir räkningen fel när den bokförs." },
      { type: "h3", text: "Kan vi räkna med en handdator?" },
      { type: "p", text: "Mobilappen kan läsa streckkoder, men stödet är till stor del byggt för att partnern ska göra en lösning av det. Fråga vad som ingår, och vad som kräver ett tillägg." },
      { type: "statusBox", items: [
        "Streckkoder läses med kameran eller med en handdator som kör Android 11 eller senare.",
        "Flera kan dela på räkningen med inventeringsdokument, men det fungerar inte för lagerplatser.",
      ] },
      { type: "h2", text: "Får vi sluta stänga?" },
      { type: "p", text: "Lagen om inventering av varulager är en skattelag. Den kräver att varje post i lagret inventeras, men säger inte att allt måste räknas samma dag. Räknar ni före balansdagen måste värdet gå att justera på ett tillfredsställande sätt för det som händer fram till dess. Det ställer krav på att in- och utleveranser bokförs löpande. Kom överens med revisorn innan ni slopar årsinventeringen." },
      { type: "h2", text: "Så kan det se ut hos er" },
      { type: "p", text: "Ett räkneexempel med påhittade siffror. Säg att lagret har 6 000 artiklar. De 600 viktigaste räknas varje månad och resten en gång om året. Det blir 12 600 räkningar om året, eller ungefär 50 per arbetsdag. Tar varje räkning två minuter går det åt knappt två timmar om dagen, eller 420 timmar på ett år." },
      { type: "p", text: "Jämför med att stänga. Tio personer som räknar i tre dagar lägger 240 timmar. Att räkna löpande tar alltså mer tid i det här exemplet, inte mindre. Räknar ni de viktigaste artiklarna varje kvartal i stället blir det 260 timmar, och då är det ungefär jämnt." },
      { type: "p", text: "Det ni får för tiden är ett saldo som går att lita på även i mars, och ett lager som kan leverera i mellandagarna. Vad det är värt beror på hur ofta en säljare idag lovar något som inte finns." },
      { type: "h2", text: "En streckkod är inte ordning" },
      { type: "p", text: "Pallen längst in är uppmärkt, sökbar och finns på rätt plats i systemet. Ingen vet vad det är. De flesta lager har nog några sådana artiklar: utgångna, dubbla eller upplagda av någon som har slutat." },
      { type: "p", text: "Följer de med till det nya systemet blir de bara lättare att hitta. Gå igenom artikelregistret före bytet och fråga vad som inte har sålts på två år." },
      { type: "h2", text: "Skriv in det i kravspecifikationen" },
      { type: "quote", text: "Beskriv hur vi räknar en del av lagret varje vecka medan det är öppet: vem får listan, hur registreras antalet och vad händer när saldot inte stämmer?" },
      { type: "p", text: "Ställ sedan tre frågor till partnern:" },
      { type: "ol", items: [
        "Kan ni visa en räkning på en handdator, från lista till bokförd skillnad?",
        "Vad av det ingår i Business Central, och vad är ett tillägg med egen kostnad?",
        "Hur ser vi varför saldot blev fel, och inte bara att det blev fel?",
      ] },
      { type: "p", text: "Den tredje är viktigast. Att rätta saldot är lätt. Att slippa rätta samma sak nästa månad är svårare." },
      { type: "h2", text: "Thomas reflekterar" },
      { type: "p", text: "Det är lätt att förväxla en streckkod med ordning. Så här skulle jag fråga ledningsgruppen: hur mycket av verksamheten har ni digitaliserat, och hur mycket har bara fått en streckkod?" },
      { type: "h2", text: "Gå vidare" },
      { type: "links", items: [
        { label: "Gör en behovsanalys för affärssystem", href: "/ERPbehovsanalys/" },
        { label: "Stöd till er kravspecifikation", href: "/kravspecifikation/" },
        { label: "Tilläggslösningar för Business Central", href: "/tillagg/business-central/" },
      ] },
      { type: "h2", text: "Källor" },
      { type: "links", items: [
        { label: "Microsoft: Räkna och justera lager", href: "https://learn.microsoft.com/en-us/dynamics365/business-central/inventory-how-count-adjust-reclassify" },
        { label: "Microsoft: Streckkoder i mobilappen", href: "https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/developer/devenv-mobile-app-barcode-scanning" },
        { label: "Riksdagen: Lag (1955:257) om inventering av varulager för inkomstbeskattningen", href: "https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/lag-1955257-om-inventering-av-varulager-for_sfs-1955-257/" },
      ] },
    ],
  },
  "nar-ar-era-siffror-klara": {
    interviews: [
      {
        dateLabel: "Torsdag 9 november 2006",
        heading: "Han är nästan klar med oktober",
        image: { url: mats2006.url, width: 1500, height: 892, alt: "Svartvitt foto av en ung man i skjorta och slips vid ett skrivbord med en tjock datorskärm och en räknemaskin med lång pappersremsa. Bakom honom en bokhylla full av pärmar. AI-genererad bild." },
        caption: "En datorskärm, hundra pärmar och en räknemaskin.",
        place: "JÖNKÖPING.",
        intro: "Mats, 36, är ekonomichef på samma grossist som Birgitta, Roger och Annika.",
        qa: [
          { q: "När är bokslutet klart?", a: "– När alla har lämnat in sina kvitton." },
          { q: "Och när är det?", a: "– Strax före nästa bokslut." },
          { q: "Stämmer lagret?", a: "– En dag om året. Det är inte idag." },
          { q: "Vad är det i pärmarna?", a: "– Allt som står i datorn." },
          { q: "Varför skriver ni ut det?", a: "– Om datorn skulle ha fel." },
          { q: "Vad säger vd:n om siffrorna?", a: "– Att han har andra." },
        ],
        verdict: "Siffrorna stämmer. Alla fyra versionerna.",
      },
      {
        dateLabel: "Idag",
        heading: "Han är fortfarande nästan klar",
        image: { url: matsIdag.url, width: 1536, height: 1024, alt: "Samma man, tjugo år äldre, vid samma skrivbord med två platta skärmar och samma räknemaskin. Bokhyllan är fortfarande full av pärmar. AI-genererad bild." },
        caption: "Två datorskärmar, hundra pärmar och en räknemaskin.",
        place: "JÖNKÖPING.",
        intro: "Mats, 56, har fått rapporter i realtid.",
        qa: [
          { q: "Så nu är bokslutet klart direkt?", a: "– Nej, jag väntar på filen." },
          { q: "Vilken fil?", a: "– Bokslut_slutlig_ny_3." },
          { q: "Vad är det för fel på rapporten?", a: "– Inget. Men den visar systemets siffror." },
          { q: "Kan inte systemet stämma av banken?", a: "– Jo, det föreslår och jag godkänner." },
          { q: "Och sedan är du klar?", a: "– Sedan kontrollerar jag i Excel." },
          { q: "Vilken siffra är rätt?", a: "– Min." },
        ],
        verdict: "Realtid, med åtta dagars fördröjning.",
      },
      {
        dateLabel: "Torsdag 6 november 2036",
        heading: "Oktober blev klar utan honom",
        image: { url: mats2036.url, width: 1536, height: 1024, alt: "Samma man, nu gråhårig, med en kaffekopp vid ett tomt skrivbord med räknemaskinen. Bokhyllan är tom så när som på en pärm, och i fönstret står en rosa pelargon. AI-genererad bild." },
        caption: "En kaffekopp, en pärm och en räknemaskin. Pelargonen kommer från Birgitta.",
        place: "JÖNKÖPING.",
        intro: "Mats, 66, har ett bokslut som gör sig självt.",
        qa: [
          { q: "När blev oktober klar?", a: "– Klockan tre på natten den första november." },
          { q: "Var du med?", a: "– Nej. Jag kom in ändå. Det var en lördag." },
          { q: "Hittade du något fel?", a: "– En agent ville skriva av fjorton pallar toner på tjugo år." },
          { q: "Vad gör du om dagarna?", a: "– Exporterar siffrorna till Excel." },
          { q: "Varför det?", a: "– Styrelsen vill veta vilken som är min." },
          { q: "Vad är det i pärmen?", a: "– Dokumentationen från vårt projekt för att bli ett papperslöst kontor." },
          { q: "Och räknemaskinen?", a: "– Man vill ju kunna kontrollräkna." },
        ],
        verdict: "Bokslutet gör sig självt. Förtroendet tar längre tid.",
      },
    ],
    statusDate: "december 2026",
    body: [
      { type: "h2", text: "Vad går redan idag?" },
      { type: "p", text: "Mats har rätt i att systemet kan stämma av banken, i alla fall en bit. Business Central gör först en vanlig automatisk matchning. Det som blir över kan Copilot gå igenom: den jämför datum, belopp och text och föreslår vad som hör ihop, eller vilket konto det ska bokföras på. Inget av Copilots förslag sparas förrän någon har godkänt det." },
      { type: "p", text: "Excel behöver inte heller vara fienden. En ekonomisk rapport kan kopplas till en Excelmall som fylls med aktuella siffror från systemet. Då är filen ett sätt att visa siffrorna, inte en egen version av dem. Så länge ingen skriver över dem." },
      { type: "h2", text: "Det säljdemon kanske inte tar upp" },
      { type: "p", text: "Här är frågorna att ta med till partnern och vad Microsofts egen dokumentation säger i {statusDate}." },
      { type: "h3", text: "Blir bokslutet klart av sig självt?" },
      { type: "p", text: "Nej. Business Central tvingar er inte ens att stänga perioder. Vid månadsslutet ska någon fortfarande bokföra det som ligger kvar, stämma av reskontrorna och köra avskrivningarna. Vem som gör vad, och i vilken ordning, bestämmer ni." },
      { type: "h3", text: "Kan någon bokföra i en månad som är klar?" },
      { type: "p", text: "Ja, om ni inte hindrar det. Inte ens ett stängt räkenskapsår stoppar ny bokföring. Men det går att ange mellan vilka datum bokföring är tillåten, för hela företaget och per användare. Fråga hur partnern brukar ställa in det, och vem som får göra undantag." },
      { type: "h3", text: "Hur mycket klarar bankavstämningen?" },
      { type: "statusBox", items: [
        "Microsoft kallar funktionen för en förhandsversion, och en administratör måste slå på den.",
        "Den klarar ungefär 3 000 öppna bankposter inom kontoutdragets datum.",
        "Svenska finns med bland språken som stöds.",
      ] },
      { type: "h2", text: "Behöver ni pärmarna?" },
      { type: "p", text: "”Om datorn skulle ha fel”, sa Mats 2006. Då var det också lag på att spara papperen ett tag. Sedan den 1 juli 2024 får företag förstöra pappershandlingar med räkenskapsinformation när informationen har förts över på ett säkert sätt, till exempel till en fil." },
      { type: "p", text: "Informationen ska däremot sparas lika länge som förut: till och med det sjunde året efter det kalenderår då räkenskapsåret avslutades. Prata med revisorn innan ni tömmer hyllan." },
      { type: "p", text: "Byter ni system är en annan fråga större än pärmarna. Hur läser ni det gamla systemets bokföring om sju år?" },
      { type: "h2", text: "Så kan det se ut hos er" },
      { type: "p", text: "Ett räkneexempel med påhittade siffror. Säg att fyra personer lägger två dagar var på varje månadsbokslut. Det är 64 timmar. Fyra av dem går åt till att stämma av banken och 32 till att jaga kvitton, attester och svar." },
      { type: "p", text: "Halverar ni tiden för banken sparar ni två timmar i månaden. Halverar ni jagandet sparar ni 16. I det här exemplet är alltså en tydlig sista dag för kvitton värd åtta gånger mer än AI-funktionen." },
      { type: "p", text: "Väntan kostar också. Blir en prislista fel den 1 oktober, och det syns först i bokslutet den 9 november, har ni sålt till fel pris i över fem veckor." },
      { type: "h2", text: "Vilken siffra är rätt?" },
      { type: "p", text: "”Min”, säger Mats, och det säger nog säljchefen också. Räknas en order när den registreras eller när den bekräftas? Är marginalen före eller efter frakt? Det löser inget system. Kom överens i ledningsgruppen före bytet, annars får ni samma diskussion i ett nytt program." },
      { type: "h2", text: "Skriv in det i kravspecifikationen" },
      { type: "quote", text: "Beskriv vår månad från sista bankdagen till färdig rapport: vilka steg gör systemet, vilka godkänner vi, vem ansvarar för varje steg och hur stängs månaden för mer bokföring?" },
      { type: "p", text: "Ställ sedan tre frågor till partnern:" },
      { type: "ol", items: [
        "Kan ni visa en bankavstämning med en fil från vår bank, även de rader som inte matchar?",
        "Hur uppdateras våra rapporter i Excel från systemet, utan att någon kopierar siffror?",
        "Hur kommer vi åt bokföringen i det gamla systemet under hela den tid den ska sparas?",
      ] },
      { type: "p", text: "Den tredje är lätt att glömma tills någon stänger av den gamla servern." },
      { type: "h2", text: "Thomas reflekterar" },
      { type: "p", text: "Jag har arbetat med affärssystem sedan 1986, och Excel har överlevt många av dem. Jag tror inte att målet ska vara att bli av med kalkylarket. Det räcker långt om alla öppnar samma." },
      { type: "h2", text: "Gå vidare" },
      { type: "links", items: [
        { label: "Gör en behovsanalys för affärssystem", href: "/ERPbehovsanalys/" },
        { label: "Stöd till er kravspecifikation", href: "/kravspecifikation/" },
        { label: "Läs mer om Business Central", href: "/businesscentral/" },
      ] },
      { type: "h2", text: "Källor" },
      { type: "links", items: [
        { label: "Microsoft: Bankavstämning med Copilot", href: "https://learn.microsoft.com/en-us/dynamics365/business-central/bank-reconciliation-with-copilot" },
        { label: "Microsoft: Uppgifter vid periodens slut", href: "https://learn.microsoft.com/en-us/dynamics365/business-central/year-how-complete-period-end-processes" },
        { label: "Microsoft: Ekonomiska rapporter i Excel", href: "https://learn.microsoft.com/en-us/dynamics365/business-central/finance-financial-reporting-view-a-report" },
        { label: "Microsoft: Språk och länder för Copilot och agenter", href: "https://learn.microsoft.com/en-us/dynamics365/business-central/copilot-agents-region-language-availability" },
        { label: "Svensk författningssamling: Lag (2024:342) om ändring i bokföringslagen", href: "https://svenskforfattningssamling.se/sites/default/files/sfs/2024-05/SFS2024-342.pdf" },
      ] },
    ],
  },
  "tror-ni-pa-er-saljprognos": {
    interviews: [
      {
        dateLabel: "Torsdag 16 november 2006",
        heading: "Affären ligger på åttio procent",
        image: { url: carina2006.url, width: 1500, height: 892, alt: "Svartvitt foto av en leende kvinna i kavaj med en mobiltelefon, vid en öppen baklucka full av kartonger och kataloger. Framför kartongerna står en champagneflaska med rosett. AI-genererad bild." },
        caption: "Champagneflaskan väntar på att affären ska gå i mål.",
        place: "JÖNKÖPING.",
        intro: "Carina, 34, är säljare på samma grossist som Birgitta, Roger, Annika och Mats.",
        qa: [
          { q: "Hur går det med den stora affären?", a: "– Bra. Den ligger på åttio procent." },
          { q: "Vad är det som saknas?", a: "– Att de bestämmer sig." },
          { q: "Hur räknar du fram åttio?", a: "– Sjuttio låter osäkert. Nittio måste man förklara." },
          { q: "Finns varorna i lager?", a: "– Jag ringde Annika. Hon sa nej, men på ett positivt sätt." },
          { q: "När skriver du besöksrapporten?", a: "– På fredag. Då minns jag bara det viktigaste." },
          { q: "Och flaskan?", a: "– Den öppnar vi när de skriver på." },
        ],
        verdict: "Affären är nästan klar.",
      },
      {
        dateLabel: "Idag",
        heading: "Nu ligger affären på nittio procent",
        image: { url: carinaIdag.url, width: 1500, height: 892, alt: "Samma kvinna, tjugo år äldre, i vinterjacka med en smart telefon vid samma baklucka med kartonger och kataloger. Champagneflaskan står kvar, nu dammig och med blekt rosett. AI-genererad bild." },
        caption: "Samma flaska idag. Affären står i CRM-systemet.",
        place: "JÖNKÖPING.",
        intro: "Carina, 54, har fått ett CRM-system.",
        qa: [
          { q: "Hur går det med den stora affären?", a: "– Framåt. Nu ligger den på nittio procent." },
          { q: "Vad säger systemet?", a: "– Att den skulle ha varit klar i mars." },
          { q: "Vad gör du då?", a: "– Ändrar till juni." },
          { q: "Vem skriver besöksrapporterna?", a: "– Systemet. Jag godkänner." },
          { q: "Vad stod det i den senaste?", a: "– ”Kunden återkommer.”" },
          { q: "Vad gör säljchefen med prognosen?", a: "– Drar av tio procent. Det vet vi, så vi lägger på tio." },
          { q: "Och flaskan?", a: "– Den blir bara bättre." },
        ],
        verdict: "Affären är flyttad. Till juni.",
      },
      {
        dateLabel: "Torsdag 13 november 2036",
        heading: "Till slut gick affären att stänga",
        image: { url: carina2036.url, width: 1500, height: 892, alt: "Samma kvinna, nu gråhårig, i ljus kappa med en kaffemugg vid en tom baklucka. Den gamla champagneflaskan används som vas åt en rosa pelargon. AI-genererad bild." },
        caption: "Flaskan har äntligen öppnats. Blomman kommer från Birgitta.",
        place: "JÖNKÖPING.",
        intro: "Carina, 64, har fått hjälp av en AI-agent.",
        qa: [
          { q: "Blev det någon affär till slut?", a: "– Nej. Men vi lyckades äntligen stänga affärsmöjligheten i CRM-systemet." },
          { q: "Vem stängde den?", a: "– En agent. Den hade inga känslor för kunden." },
          { q: "Vad sa kunden?", a: "– Att de köpte av någon annan 2007." },
          { q: "Och prognosen?", a: "– Den är hälften så stor. Men den stämmer." },
          { q: "Vad gör du om dagarna?", a: "– Fikar med kunder. Det får agenterna inte göra." },
          { q: "Vad hände med flaskan?", a: "– Vi öppnade den ändå. Luften hade gått ur den, men blomman trivs." },
        ],
        verdict: "Affären är stängd. Det tog trettio år.",
      },
    ],
    statusDate: "december 2026",
    body: [
      { type: "h2", text: "Vad går redan idag?" },
      { type: "p", text: "Carina slipper skriva besöksrapporten, i alla fall när mötet hålls i Teams. Då kan Microsofts säljagent göra en sammanfattning som går att spara i Dynamics 365 Sales. Säljaren kan ändra i texten innan den sparas." },
      { type: "p", text: "Systemet kan också ge varje öppen affär ett poängtal, utifrån hur tidigare affärer har gått. Det ersätter inte säljarens bedömning, men det är svårare att tala omkull." },
      { type: "h2", text: "Det säljdemon kanske inte tar upp" },
      { type: "p", text: "Här är frågorna att ta med till partnern och vad Microsofts egen dokumentation säger i {statusDate}." },
      { type: "h3", text: "Fungerar sammanfattningen på alla kundbesök?" },
      { type: "p", text: "Nej. Mötet måste transkriberas. Ett besök ute hos kunden utan Teams får någon fortfarande skriva om själv." },
      { type: "h3", text: "Kan säljarna fortfarande lägga på tio procent?" },
      { type: "p", text: "Ja. Prognosen går att ändra för hand, om den är inställd så. Men ändringarna sparas i en historik, så det går att se vad systemet räknade fram och vad någon har justerat." },
      { type: "h3", text: "Vad behöver systemet för att kunna bedöma affärerna?" },
      { type: "p", text: "Förluster. Det lär sig av affärer som har stängts, både vunna och förlorade. Om ingen stänger sina förlorade affärer finns det inget att lära av." },
      { type: "statusBox", items: [
        "Poängsättningen kräver minst 40 vunna och 40 förlorade affärer från de senaste två åren.",
        "Med licensen Dynamics 365 Sales Enterprise ingår 1 500 poängsatta poster i månaden.",
        "Återkommande möten, och möten som har skapats inifrån Dynamics 365 Sales, får ingen sammanfattning att spara.",
      ] },
      { type: "h2", text: "Våga förlora affären" },
      { type: "p", text: "Den svåraste knappen i ett CRM-system är den som stänger en affär som förlorad. Därför ligger den kvar och flyttas från mars till juni. Det kostar inget att låta den stå, tror man." },
      { type: "p", text: "Men fler än säljarna läser prognosen. Annika köper in efter den och Mats planerar likviditeten efter den. Är hälften önsketänkande hamnar det till slut på en pall längst in på lagret." },
      { type: "p", text: "Bestäm en regel före bytet. Till exempel: har ingen pratat med kunden på tre månader, eller har slutdatumet flyttats två gånger, ska affären stängas eller motiveras på nytt. Och ta inte med alla gamla affärer till det nya systemet." },
      { type: "h2", text: "Så kan det se ut hos er" },
      { type: "p", text: "Ett räkneexempel med påhittade siffror. Säg att ni har tolv öppna affärer på 500 000 kronor var, och att alla ligger på åttio procent. Då visar prognosen 4,8 miljoner." },
      { type: "p", text: "I verkligheten brukar var tredje affär bli av. Det ger fyra affärer och två miljoner. Skillnaden på 2,8 miljoner är inte säljarnas fel. Den beror på att åttio procent betyder ”jag hoppas”." },
      { type: "p", text: "Stäng de fem affärer där ingen har hört av kunden på ett halvår. Ni säljer fortfarande till samma fyra kunder, men nu lägger ni tiden på sju i stället för tolv." },
      { type: "h2", text: "Skriv in det i kravspecifikationen" },
      { type: "quote", text: "Beskriv hur en affär går från första kontakt till vunnen eller förlorad: vad krävs för att byta steg, när ska den stängas och vem ser när någon ändrar prognosen?" },
      { type: "p", text: "Ställ sedan tre frågor till partnern:" },
      { type: "ol", items: [
        "Kan ni visa hur vi hittar alla affärer där slutdatumet har flyttats mer än en gång?",
        "Vad får våra säljare ut av att fylla i systemet, förutom att chefen kan läsa det?",
        "Vilka av AI-funktionerna ingår i licensen, och hur mycket data behöver vi innan de fungerar?",
      ] },
      { type: "p", text: "Den andra är viktigast. Får säljarna inget tillbaka blir systemet en besöksrapport på fredag." },
      { type: "h2", text: "Thomas reflekterar" },
      { type: "p", text: "Jag har sett många säljprognoser genom åren. Det svåra har sällan varit att räkna. Det svåra är att säga högt att en affär är förlorad, särskilt om man redan har köpt flaskan." },
      { type: "h2", text: "Gå vidare" },
      { type: "links", items: [
        { label: "Behovsanalys för sälj och marknad", href: "/CRMbehovsanalys/" },
        { label: "Läs mer om Dynamics 365 Sales", href: "/d365sales/" },
        { label: "Stöd till er kravspecifikation", href: "/kravspecifikation/" },
      ] },
      { type: "h2", text: "Källor" },
      { type: "links", items: [
        { label: "Microsoft: Spara mötesanteckningar i CRM", href: "https://learn.microsoft.com/en-us/microsoft-sales-copilot/view-meeting-summary-recap" },
        { label: "Microsoft: Justera värden i en prognos", href: "https://learn.microsoft.com/en-us/dynamics365/sales/adjust-values-in-forecast" },
        { label: "Microsoft: Poängsättning av leads och affärer", href: "https://learn.microsoft.com/en-ca/dynamics365/sales/digital-selling-scoring" },
        { label: "Microsoft: Stäng affärer som vunna eller förlorade", href: "https://learn.microsoft.com/en-us/dynamics365/sales/close-opportunity-won-lost-sales" },
      ] },
    ],
  },
};
