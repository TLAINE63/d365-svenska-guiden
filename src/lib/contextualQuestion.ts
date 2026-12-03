/**
 * Ämnesanpassad frågeruta i guider och artiklar: en konkret fråga om affärssystem, CRM eller partnerval
 * i stället för en allmän kontaktruta. Bara text och ämnesval; frågan går via befintligt rådgivningsflöde.
 */
export type QuestionArea = "partner" | "crm" | "affarssystem" | "general";

export interface QuestionCopy {
  area: QuestionArea;
  /** Ämnesrad i mejlet till Thomas och "Gäller" i ärendet. */
  helpWith: string;
  eyebrow: string;
  heading: string;
  text: string;
  cta: string;
  messageLabel: string;
  /** Exempel på frågor: ett klick fyller i frågefältet, besökaren kan ändra innan inskick. */
  suggestions: string[];
}

const AREA_PATTERNS: [Exclude<QuestionArea, "general">, RegExp][] = [
  ["partner", /partner|leverantör|konsultbolag/i],
  ["crm", /\bcrm\b|sälj|sales|kundservice|customer service|customer insights|marketing|marknadsföring|field service|fältservice|contact center|kundtjänst/i],
  ["affarssystem", /affärssystem|\berp\b|business central|finance|supply chain|f&scm|ekonomisystem/i],
];

/** Titeln väger tyngst; därefter kategori och taggar. Vid lika går partner före CRM före affärssystem. */
export function resolveQuestionArea(input: { title?: string; category?: string; tags?: string[] }): QuestionArea {
  const title = input.title ?? "";
  for (const [area, re] of AREA_PATTERNS) if (re.test(title)) return area;
  const labels = [input.category ?? "", ...(input.tags ?? [])];
  let best: QuestionArea = "general";
  let bestCount = 0;
  for (const [area, re] of AREA_PATTERNS) {
    const count = labels.filter((l) => re.test(l)).length;
    if (count > bestCount) { best = area; bestCount = count; }
  }
  return best;
}

const COMMON_TEXT = "Thomas Laine svarar personligen via e-post. Inget möte krävs.";

export const QUESTION_COPY: Record<QuestionArea, QuestionCopy> = {
  partner: {
    area: "partner",
    helpWith: "Fråga om partnerval",
    eyebrow: "Fråga om partnerval",
    heading: "Vilken fråga har ni om valet av Dynamics 365-partner?",
    text: `Till exempel hur partners skiljer sig åt, vad som är rimligt i en offert eller när ett partnerbyte lönar sig. ${COMMON_TEXT}`,
    cta: "Ställ en fråga om partnerval",
    messageLabel: "Er fråga om partnerval",
    suggestions: [
      "Vilka partners brukar passa ett bolag i vår bransch och storlek?",
      "Vad bör vi fråga en partner innan vi tar in offert?",
      "När lönar det sig att byta partner?",
    ],
  },
  crm: {
    area: "crm",
    helpWith: "Fråga om CRM",
    eyebrow: "Fråga om CRM",
    heading: "Vilken fråga har ni om CRM?",
    text: `Till exempel vilken lösning som passar er säljprocess eller kundservice, vad ett införande brukar kosta eller hur lång tid det tar. ${COMMON_TEXT}`,
    cta: "Ställ en fråga om CRM",
    messageLabel: "Er fråga om CRM",
    suggestions: [
      "Vilken Dynamics 365-lösning passar vår säljprocess?",
      "Vad är en rimlig budget för ett CRM-införande hos oss?",
      "Hur lång tid tar det att införa CRM?",
    ],
  },
  affarssystem: {
    area: "affarssystem",
    helpWith: "Fråga om affärssystem",
    eyebrow: "Fråga om affärssystem",
    heading: "Vilken fråga har ni om affärssystem?",
    text: `Till exempel om Business Central eller Finance & Supply Chain Management passar er, vad ett byte brukar kosta eller när det är läge att byta. ${COMMON_TEXT}`,
    cta: "Ställ en fråga om affärssystem",
    messageLabel: "Er fråga om affärssystem",
    suggestions: [
      "Passar Business Central eller Finance & Supply Chain Management oss bäst?",
      "Vad är en rimlig budget för att byta affärssystem?",
      "När är det läge att byta affärssystem?",
    ],
  },
  general: {
    area: "general",
    helpWith: "Fråga till d365.se",
    eyebrow: "Ställ en fråga",
    heading: "Vilken fråga har ni om CRM- eller affärssystem (ERP) eller partnerval?",
    text: `Skicka en kort fråga så får ni ett rakt svar eller vägledning om nästa steg. ${COMMON_TEXT}`,
    cta: "Ställ en fråga",
    messageLabel: "Er fråga",
    suggestions: [
      "Vilken Dynamics 365-lösning passar ett bolag som vårt?",
      "Vad är en rimlig budget för vårt projekt?",
      "Hur väljer vi rätt partner?",
    ],
  },
};
