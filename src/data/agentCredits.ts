/**
 * Microsofts uppskattade Copilot Credits per uppgift för färdigbyggda Dynamics 365-agenter.
 * Importfri data: delas av kalkylen på /kostnad/ och produktsidornas agenttabeller.
 * Alla intervall är Microsofts egna uppskattningar (billing update 2026-12-03), inte d365.se:s.
 */
const D = "Dynamics\u00A0365";

export const AGENT_CREDITS_SOURCE = {
  name: "Microsoft Licensing Resources: Dynamics 365 Agents and Tools Billing Update",
  url: "https://www.microsoft.com/en-us/licensing/news/d365agents-copilot-credits",
  published: "2026-12-03",
  checked: "2026-12-16",
} as const;

/** Microsofts listpris vid löpande betalning (pay-as-you-go), USD per Copilot Credit. */
export const USD_PER_CREDIT = 0.01;
/** Varje anrop till ett MCP-verktyg i Business Central, Finance & Operations och Commerce. */
export const MCP_CREDITS_PER_CALL = 0.1;

export type AgentProduct = "bc" | "finance" | "scm" | "po" | "sales" | "service" | "ci";
export type Complexity = "light" | "medium" | "heavy";
export type CreditRange = readonly [number, number];

export const COMPLEXITY_LABEL: Record<Complexity, string> = { light: "Enkel", medium: "Medel", heavy: "Hög" };
export const COMPLEXITIES: Complexity[] = ["light", "medium", "heavy"];

export interface AgentCredit {
  key: string;
  product: AgentProduct;
  name: string;
  /** Vad agenten gör, kort. */
  what: string;
  /** Enheten som volymen anges i, t.ex. "leverantörsfakturor". */
  unitPlural: string;
  /** Enheten i tabeller, t.ex. "per leverantörsfaktura". */
  per: string;
  ranges: Record<Complexity, CreditRange>;
  /** Samma förbrukning oavsett komplexitet enligt Microsoft. */
  flat?: boolean;
  /** Tillkommande credits per uppgift utöver agentens egna (t.ex. dokumenttolkning). */
  addOn?: Record<Complexity, number>;
  /** Vad Microsoft menar med respektive nivå. */
  levels?: Record<Complexity, string>;
  note?: string;
}

export const AGENT_PRODUCTS: { key: AgentProduct; label: string; license: string; phase: string; path: string }[] = [
  { key: "bc", label: "Business\u00A0Central", license: "Business Central-licens", phase: "januari 2027", path: "/businesscentral/" },
  { key: "finance", label: "Finance", license: `${D} Finance Premium`, phase: "januari 2027", path: "/finance-supply-chain/" },
  { key: "scm", label: "Supply Chain Management", license: "Supply Chain Management Premium", phase: "januari 2027", path: "/finance-supply-chain/" },
  { key: "po", label: "Project Operations", license: `${D} Project Operations`, phase: "januari 2027 (Approvals Agent februari 2027)", path: "/d365projectoperations/" },
  { key: "sales", label: `${D}\u00A0Sales`, license: "Sales Professional, Enterprise eller Premium", phase: "februari 2027", path: "/d365sales/" },
  { key: "service", label: "Customer\u00A0Service", license: `${D} Customer Service`, phase: "februari 2027", path: "/d365customerservice/" },
  { key: "ci", label: "Customer\u00A0Insights", license: `${D} Customer Insights`, phase: "februari 2027", path: "/d365marketing/" },
];

const same = (r: CreditRange): Record<Complexity, CreditRange> => ({ light: r, medium: r, heavy: r });
const EXPENSE_REPORT: Pick<AgentCredit, "ranges" | "levels" | "what" | "unitPlural" | "per"> = {
  what: "Skapar utläggsrapporter från kvitton, kontrollerar dem mot policy och skickar dem för godkännande.",
  unitPlural: "utläggsrapporter", per: "per utläggsrapport",
  ranges: { light: [15, 25], medium: [20, 30], heavy: [25, 35] },
  levels: { light: "1–4 utläggsrader", medium: "5–7 utläggsrader", heavy: "8–10 utläggsrader" },
};

export const AGENT_CREDITS: AgentCredit[] = [
  {
    key: "bc-payables", product: "bc", name: "Payables Agent",
    what: "Tolkar leverantörsfakturor från e-post, matchar leverantör och inköpsorder och skapar utkast för granskning.",
    unitPlural: "leverantörsfakturor", per: "per leverantörsfaktura",
    ranges: { light: [70, 75], medium: [75, 150], heavy: [150, 300] },
    levels: {
      light: "1–2 rader, känd leverantör, ingen ordermatchning",
      medium: "3–8 rader eller ordermatchning med angivet ordernummer",
      heavy: "9 rader eller fler, flera inköpsorder eller saknat ordernummer",
    },
  },
  {
    key: "bc-sales-order", product: "bc", name: "Sales Order Agent",
    what: "Läser kundförfrågningar per e-post, kontrollerar pris och tillgänglighet och tar fram offert eller order.",
    unitPlural: "orderförfrågningar", per: "per orderförfrågan",
    ranges: { light: [30, 50], medium: [50, 120], heavy: [120, 250] },
    levels: {
      light: "En tydlig förfrågan om kända artiklar",
      medium: "Flera artiklar eller ofullständig förfrågan med bilagor och följdfrågor",
      heavy: "Lång dialog med otydliga artiklar, leveransbegränsningar och ändrade offerter",
    },
  },
  {
    key: "bc-expense", product: "bc", name: "Expense Agent",
    what: "Läser kvitton, kategoriserar utlägg, kontrollerar dem mot policy och bygger utläggsrapporter.",
    unitPlural: "kvitton", per: "per kvitto",
    ranges: { light: [10, 15], medium: [15, 20], heavy: [25, 30] },
    levels: {
      light: "Få rader på kvittot, inga policyregler",
      medium: "Policykontroller och flaggade avvikelser",
      heavy: "Uppdelning av rader, momsberäkning och gruppering",
    },
  },
  {
    key: "fin-invoice-capture", product: "finance", name: "Invoice Capture",
    what: "Läser huvud- och raduppgifter på leverantörsfakturor och skapar väntande fakturor.",
    unitPlural: "leverantörsfakturor", per: "per leverantörsfaktura",
    ranges: { light: [15, 25], medium: [45, 55], heavy: [120, 140] },
    addOn: { light: 1, medium: 2, heavy: 5 },
    levels: { light: "En sida", medium: "Två sidor", heavy: "Fem sidor" },
    note: "Azure Document Intelligence tillkommer med cirka 1 credit per sida och är inräknat i kalkylen.",
  },
  { key: "fin-expense", product: "finance", name: "Expense Agent", ...EXPENSE_REPORT },
  {
    key: "fin-account-rec", product: "finance", name: "Account Reconciliation Agent",
    what: "Hittar avvikelser mellan huvudbok och reskontra och föreslår förklaringar och matchningar.",
    unitPlural: "avstämningsavvikelser", per: "per avvikelse", ranges: same([5, 5]), flat: true,
  },
  {
    key: "scm-procurement-in", product: "scm", name: "Procurement Agent (inkommande)",
    what: "Läser leverantörsmejl som orderbekräftelser, ändringar och annulleringar och föreslår uppdateringar av inköpsorder.",
    unitPlural: "inkommande leverantörsmejl", per: "per inkommande mejl",
    ranges: { light: [60, 75], medium: [70, 85], heavy: [80, 110] },
    levels: { light: "1–2 inköpsorder i mejlet", medium: "3–5 inköpsorder", heavy: "6–9 inköpsorder" },
  },
  {
    key: "scm-procurement-out", product: "scm", name: "Procurement Agent (utgående)",
    what: "Skriver och skickar mejl till leverantörer om förfrågningar, bekräftelser, ändringar och påminnelser.",
    unitPlural: "skickade leverantörsmejl", per: "per skickat mejl", ranges: same([15, 25]), flat: true,
  },
  {
    key: "po-time-entry", product: "po", name: "Time Entry Agent",
    what: "Tar fram och skickar in tidrapporter utifrån kalender, projekttilldelning och tidigare rapporter.",
    unitPlural: "tidrapporter", per: "per tidrapport",
    ranges: { light: [10, 20], medium: [20, 30], heavy: [30, 40] },
    levels: { light: "1–3 tidrader", medium: "4–6 tidrader", heavy: "7–10 tidrader" },
  },
  { key: "po-expense", product: "po", name: "Expense Agent", ...EXPENSE_REPORT },
  {
    key: "po-approvals", product: "po", name: "Approvals Agent",
    what: "Granskar tid, utlägg och projektaktiviteter mot era attestregler.",
    unitPlural: "godkännanden", per: "per godkännande", ranges: same([5, 10]), flat: true,
  },
  {
    key: "sales-qualification", product: "sales", name: "Sales Qualification Agent",
    what: "Undersöker, rangordnar och bearbetar inkommande leads och lämnar över säljklara leads till säljarna.",
    unitPlural: "leads", per: "per lead",
    ranges: { light: [110, 150], medium: [165, 185], heavy: [190, 210] },
    levels: {
      light: "Företag med mycket offentlig information",
      medium: "Företag med viss offentlig information",
      heavy: "Företag med lite offentlig information",
    },
  },
  {
    key: "sales-opportunity", product: "sales", name: "Sales Opportunity Agent",
    what: "Bevakar öppna affärsmöjligheter, flaggar risker och föreslår nästa steg.",
    unitPlural: "affärsmöjligheter", per: "per affärsmöjlighet",
    ranges: { light: [125, 150], medium: [125, 170], heavy: [180, 250] },
    levels: {
      light: "Få mejl, inga konkurrenter analyseras",
      medium: "Måttligt antal mejl, två konkurrenter",
      heavy: "Många mejl, tre konkurrenter",
    },
  },
  {
    key: "sales-enrichment", product: "sales", name: "Data Enrichment",
    what: "Fyller i och uppdaterar konton, kontakter och leads utifrån kunddialogen.",
    unitPlural: "aktiva poster", per: "per post och månad",
    ranges: { light: [25, 35], medium: [95, 115], heavy: [235, 260] },
    levels: {
      light: "Cirka 3 mejl och ett möte per månad",
      medium: "Cirka 10 mejl och möten varje vecka",
      heavy: "Cirka 25 mejl och två möten per vecka",
    },
  },
  {
    key: "service-intent", product: "service", name: "Customer Intent Agent",
    what: "Tolkar vad kunden vill i ärenden och konversationer och föreslår relevant kunskap.",
    unitPlural: "vägledda konversationer", per: "per vägledd konversation",
    ranges: { light: [15, 20], medium: [30, 35], heavy: [100, 110] },
    levels: {
      light: "Kort konversation, cirka 7 kundinlägg",
      medium: "Typisk konversation, cirka 13 kundinlägg",
      heavy: "Lång konversation, cirka 28 kundinlägg",
    },
  },
  {
    key: "ci-journey", product: "ci", name: "Journey Creation Agent",
    what: "Bygger kundresor i flera kanaler utifrån en beskrivning i naturligt språk.",
    unitPlural: "kundresor", per: "per kundresa",
    ranges: { light: [50, 65], medium: [65, 80], heavy: [120, 145] },
    levels: {
      light: "En målgrupp, en kanal, en åtgärd",
      medium: "Flera steg, väntetider och kanaler",
      heavy: "Förgreningar, flera villkor och mål",
    },
  },
  {
    key: "ci-outreach", product: "ci", name: "Outreach Optimization Agent",
    what: "Väljer sändningstid för mejl i kundresor utifrån tidigare engagemang.",
    unitPlural: "mejl med optimerad sändningstid", per: "per mejl", ranges: same([2, 3]), flat: true,
  },
];

/** Agenter som Microsoft prissätter i flera delmoment och som därför inte ryms i en enkel volymkalkyl. */
export const AGENTS_NOT_IN_CALCULATOR: Partial<Record<AgentProduct, string>> = {
  sales: "Sales Research Agent, Recommended Actions och Seller Guidance prissätts per fråga, åtgärd eller minut och ingår inte i kalkylen.",
  service: "Case Management Agent, Customer Knowledge Management Agent och Quality Evaluation Agent prissätts i flera delmoment och ingår inte i kalkylen.",
};

export const agentsForProduct = (p: AgentProduct) => AGENT_CREDITS.filter((a) => a.product === p);
export const isAgentProduct = (v: string | null | undefined): v is AgentProduct => AGENT_PRODUCTS.some((p) => p.key === v);
