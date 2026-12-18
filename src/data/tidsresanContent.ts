import img2006 from "@/assets/tidsresan/tidsresan-birgitta-2006.jpg.asset.json";
import imgIdag from "@/assets/tidsresan/tidsresan-birgitta-idag.jpg.asset.json";
import img2036 from "@/assets/tidsresan/tidsresan-birgitta-2036.jpg.asset.json";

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
  /** Månad och år då uppgifterna senast kontrollerades. Ändras på ett ställe; "{statusDate}" i texten byts mot värdet. */
  statusDate: string;
  body: TidsresanBlock[];
}

const size = { width: 1600, height: 846 };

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
        dateLabel: "Torsdag 14 januari 2027",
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
};
