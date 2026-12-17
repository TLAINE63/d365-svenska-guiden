/**
 * Större rådgivningsuppdrag: det frivilliga steget i "Ställ en fråga till Thomas".
 * Delas av formuläret, submit-inquiry och ärendevyn. Svaren är bara underlag för Thomas:
 * de sätter aldrig ärendestatus och påverkar aldrig partnerurval.
 * Avtalstexten skrivs av Thomas (site_texts-nyckeln nedan). Saknas den kan besökaren bara
 * be om ett sekretessavtal, aldrig godkänna ett.
 */
export const CONFIDENTIALITY_TEXT_KEY = "advisory.confidentiality";

type Opt = readonly [string, string];
export const INTAKE_QUESTIONS = [
  { key: "size", label: "Antal anställda", options: [["under_250", "Under 250"], ["250_999", "250–999"], ["1000_4999", "1 000–4 999"], ["5000_plus", "5 000 eller fler"]] as Opt[] },
  { key: "scope", label: "Vad gäller uppdraget?", options: [["system", "Val av system"], ["partner", "Val av partner"], ["review", "Granskning av pågående projekt"], ["partner_change", "Byte av partner"], ["other", "Något annat"]] as Opt[] },
  { key: "timeline", label: "När behöver ni komma igång?", options: [["0_3", "Inom 3 månader"], ["3_12", "Om 3–12 månader"], ["later", "Senare eller oklart"]] as Opt[] },
  { key: "role", label: "Er roll", options: [["decision", "Beslutsfattare"], ["lead", "Ansvarig för utvärderingen eller projektet"], ["other", "Annan roll"]] as Opt[] },
] as const;
export type IntakeKey = (typeof INTAKE_QUESTIONS)[number]["key"];
export type ConfidentialityStatus = "accepted" | "requested" | "none";
export interface IntakeInput { size?: string; scope?: string; timeline?: string; role?: string; confidentiality?: string; version?: string | null }
export interface StoredIntake {
  size: string; scope: string; timeline: string; role: string;
  confidentiality: { status: ConfidentialityStatus; at: string; version: string | null; text: string | null };
}

/** Kort versionsmärke för en avtalstext. Hela den godkända texten sparas alltid bredvid. */
export function agreementVersion(text: string): string {
  const s = text.trim().replace(/\r\n/g, "\n");
  let a = 0x811c9dc5, b = 0x01000193;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193) >>> 0;
    b = Math.imul(b + c, 0x85ebca6b) >>> 0;
  }
  return (a.toString(16).padStart(8, "0") + b.toString(16).padStart(8, "0")).slice(0, 10);
}

export const intakeLabel = (key: IntakeKey, value: string | null | undefined): string =>
  INTAKE_QUESTIONS.find((q) => q.key === key)?.options.find(([v]) => v === value)?.[1] ?? "–";

export function confidentialityLabel(c: StoredIntake["confidentiality"] | null | undefined): string {
  if (c?.status === "accepted") return `Sekretessavtalet godkänt${c.version ? ` (version ${c.version})` : ""}`;
  if (c?.status === "requested") return "Vill ha ett sekretessavtal före mötet (ingen avtalstext fanns att godkänna)";
  return "Ingen sekretess begärd";
}

export type IntakeResult = { ok: true; intake: StoredIntake } | { ok: false; status: 400 | 409; error: string };

/**
 * Avgör vad som sparas. Finns en avtalstext måste just den versionen vara godkänd.
 * Finns ingen text kan inget godkännas, bara önskas.
 */
export function resolveIntake(input: IntakeInput, agreementText: string | null | undefined, now: Date): IntakeResult {
  const answers = {} as Record<IntakeKey, string>;
  for (const q of INTAKE_QUESTIONS) {
    const v = input[q.key];
    if (!v || !q.options.some(([o]) => o === v)) return { ok: false, status: 400, error: "Besvara alla frågor om uppdraget." };
    answers[q.key] = v;
  }
  const text = (agreementText || "").trim();
  const at = now.toISOString();
  if (text) {
    if (input.confidentiality !== "accepted") return { ok: false, status: 400, error: "Godkänn sekretessavtalet innan ni skickar." };
    const version = agreementVersion(text);
    if (input.version !== version) return { ok: false, status: 409, error: "Sekretessavtalet har uppdaterats. Läs den aktuella texten och godkänn igen." };
    return { ok: true, intake: { ...answers, confidentiality: { status: "accepted", at, version, text } } };
  }
  if (input.confidentiality === "accepted") return { ok: false, status: 409, error: "Sekretessavtalet är inte tillgängligt just nu. Ladda om sidan och försök igen." };
  return { ok: true, intake: { ...answers, confidentiality: { status: input.confidentiality === "requested" ? "requested" : "none", at, version: null, text: null } } };
}
