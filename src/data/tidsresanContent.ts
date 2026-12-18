import img2006 from "@/assets/tidsresan/tidsresan-birgitta-2006.jpg.asset.json";
import imgIdag from "@/assets/tidsresan/tidsresan-birgitta-idag.jpg.asset.json";
import img2036 from "@/assets/tidsresan/tidsresan-birgitta-2036.jpg.asset.json";
import roger2006 from "@/assets/tidsresan/tidsresan-roger-2006.jpg.asset.json";
import rogerIdag from "@/assets/tidsresan/tidsresan-roger-idag.jpg.asset.json";
import roger2036 from "@/assets/tidsresan/tidsresan-roger-2036.jpg.asset.json";
import annika2006 from "@/assets/tidsresan/tidsresan-annika-2006.jpg.asset.json";
import annikaIdag from "@/assets/tidsresan/tidsresan-annika-idag.jpg.asset.json";
import annika2036 from "@/assets/tidsresan/tidsresan-annika-2036.jpg.asset.json";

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
          { q: "Och vad gör du med dem?", a: "– Knappar in dem i datorn." },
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
          { q: "Skulle inte det nya systemet ändra på det?", a: "– Nej, vi bad ju om att få det precis som det gamla." },
          { q: "Kan inte systemet läsa mejlen själv?", a: "– Jo, och föreslå en order." },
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
          { q: "När kom ni på det?", a: "– 2006. Det tog ett tag att få igenom." },
          { q: "Ringer kunderna fortfarande?", a: "– Ja, för att fråga om den kom fram." },
          { q: "Vad gör du om dagarna?", a: "– Tar det ingen AI-agent förstår. ”Samma som sist, fast tvärtom.”" },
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
          { q: "Och när du har semester?", a: "– Då ringer de mig." },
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
          { q: "Finns skrivaren kvar?", a: "– Skrivaren överlever oss alla." },
          { q: "Vad händer när du har semester?", a: "– Då ringer de mig." },
        ],
        verdict: "Kontrollen heter fortfarande Roger.",
      },
    ],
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
      { type: "ul", items: [
        "Partnern ansvarar för att hålla sina anpassningar uppdaterade, enligt Microsoft. Vad det arbetet kostar er framgår av ert avtal med partnern, inte av Microsofts prislista.",
        "En månad före varje större uppdatering går det att prova den nya versionen i en testmiljö. Den innehåller bara påhittade exempeldata. Fråga partnern när och hur ni kan testa med era egna.",
        "Misslyckas uppdateringen återställs den gamla versionen, och ett nytt försök görs efter sju dagar. Besked om felet skickas till de adresser som är inlagda i administrationen. Se till att någon läser dem, även i juli.",
        "Stoppar en anpassning en kritisk säkerhetsuppdatering kan den avinstalleras inom 14 dagar.",
      ] },
      { type: "h2", text: "Ta inte med er allt" },
      { type: "p", text: "”Vi ville ju ha det precis som förut”, säger Roger. Varje anpassning ni tar med ska fungera i april och oktober, år efter år. Gå igenom listan före bytet och be verksamheten förklara vad var och en gör. Vet ingen längre varför den finns kan den troligen stanna kvar." },
      { type: "p", text: "Anpassningar är inte fel. En grossist kan ha sådant som är värt att betala för varje år. Men då ska det vara ett val, och kostnaden ska vara känd." },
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
        image: { url: annika2036.url, ...annikaSize, alt: "Samma kvinna, nu gråhårig, med en kaffemugg. Den svarta pallen är öppnad och full av högar med gulnat papper. AI-genererad bild." },
        caption: "Samma lager. Pallen är öppnad.",
        place: "JÖNKÖPING.",
        intro: "Annika, 60, har ett lager som räknar sig självt.",
        qa: [
          { q: "Stämmer saldot?", a: "– På allt utom toner. Där har vi fjorton pallar för mycket." },
          { q: "Vem har beställt dem?", a: "– Fråga Roger." },
          { q: "Vad var det på pallen längst in?", a: "– Inventeringslistorna från 2006." },
          { q: "Och vad stod det på dem?", a: "– Att vi hade en pall för mycket." },
        ],
        verdict: "Nu stämmer saldot.",
      },
    ],
    body: [
      { type: "h2", text: "Vad går redan idag?" },
      { type: "p", text: "Annika skulle kunna räkna lite i taget. I Business Central kan varje artikel få en räkneperiod, till exempel en gång i månaden eller en gång om året. Då går det att räkna de dyra och lättrörliga varorna ofta och resten mer sällan." },
      { type: "p", text: "Systemet tar fram en lista över vad som står på tur. Personalen räknar, fyller i vad som faktiskt finns och bokför skillnaden." },
      { type: "h2", text: "Det säljdemon kanske inte tar upp" },
      { type: "ul", items: [
        "Listan kommer inte av sig själv. Någon måste köra funktionen, och någon måste ha tid att räkna.",
        "Microsoft beskriver räkning med utskrivna listor och varnar för att det kan ta flera dagar innan de kommer tillbaka. Under tiden kan saldot ändras. Med inventeringsdokument kan flera dela på räkningen, men det fungerar inte för lagerplatser.",
        "I december 2026 kan mobilappen läsa streckkoder, med kameran eller med en handdator som kör Android. Men stödet är till stor del byggt för att partnern ska göra en lösning av det. Fråga vad som ingår, och vad som kräver ett tillägg.",
        "Använder ni lagerplatser behöver artikeln räknas på alla lagerplatser där den ligger. Annars blir räkningen fel när den bokförs.",
      ] },
      { type: "h2", text: "Får vi sluta stänga?" },
      { type: "p", text: "Lagen om inventering av varulager är en skattelag. Den kräver att varje post i lagret inventeras, men säger inte att allt måste räknas samma dag. Räknar ni före balansdagen måste värdet gå att justera på ett tillfredsställande sätt för det som händer fram till dess. Det ställer krav på att in- och utleveranser bokförs löpande. Kom överens med revisorn innan ni slopar årsinventeringen." },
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
};
