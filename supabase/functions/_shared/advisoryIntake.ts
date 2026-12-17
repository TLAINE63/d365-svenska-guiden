/**
 * Större rådgivningsuppdrag: det frivilliga steget i "Ställ en fråga till Thomas".
 * Delas av formuläret, submit-inquiry och ärendevyn. Svaren är bara underlag för Thomas:
 * de sätter aldrig ärendestatus och påverkar aldrig partnerurval.
 * Avtalstexten skrivs av Thomas (site_texts-nyckeln nedan). Digitalt godkännande kräver både
 * en text och att Thomas har slagit på det; annars kan besökaren bara be om ett sekretessavtal.
 * Avtalet gäller först när båda parter har godkänt (läge "valid").
 */
export const CONFIDENTIALITY_TEXT_KEY = "advisory.confidentiality";
/** "1" när Thomas har slagit på digitalt godkännande. */
export const CONFIDENTIALITY_ACTIVE_KEY = "advisory.confidentiality.active";
export type NdaState = "requested" | "pending" | "valid";
export const NDA_STATES: Record<NdaState, string> = { requested: "Begärt", pending: "Inväntar godkännande", valid: "Giltigt" };

type Opt = readonly [string, string];
export const INTAKE_QUESTIONS = [
  { key: "size", label: "Antal anställda", options: [["under_250", "Under 250"], ["250_999", "250–999"], ["1000_4999", "1 000–4 999"], ["5000_plus", "5 000 eller fler"]] as Opt[] },
  { key: "scope", label: "Vad gäller uppdraget?", options: [["system", "Val av system"], ["partner", "Val av partner"], ["review", "Granskning av pågående projekt"], ["partner_change", "Byte av partner"], ["other", "Något annat"]] as Opt[] },
  { key: "timeline", label: "När behöver ni komma igång?", options: [["0_3", "Inom 3 månader"], ["3_12", "Om 3–12 månader"], ["later", "Senare eller oklart"]] as Opt[] },
  { key: "role", label: "Er roll", options: [["decision", "Beslutsfattare"], ["lead", "Ansvarig för utvärderingen eller projektet"], ["other", "Annan roll"]] as Opt[] },
] as const;
export type IntakeKey = (typeof INTAKE_QUESTIONS)[number]["key"];
export type ConfidentialityStatus = "accepted" | "requested" | "none";
export interface IntakeInput { size?: string; scope?: string; timeline?: string; role?: string; confidentiality?: string; version?: string | null; org_number?: string | null; title?: string | null; authority?: boolean | null }
export interface Confidentiality {
  status: ConfidentialityStatus; at: string; version: string | null; text: string | null;
  /** Bara vid digitalt godkännande. */
  number?: string | null; org_number?: string | null; title?: string | null; authority?: boolean;
  state?: NdaState; state_at?: string; countersigned_at?: string | null;
}
export interface StoredIntake {
  size: string; scope: string; timeline: string; role: string;
  confidentiality: Confidentiality;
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

export function confidentialityLabel(c: Confidentiality | null | undefined): string {
  if (c?.status === "accepted") return `Sekretessavtalet godkänt digitalt${c.number ? `, ${c.number}` : ""}${c.version ? ` (version ${c.version})` : ""}`;
  if (c?.status === "requested") return "Önskar ett sekretessavtal (NDA) före mötet";
  return "Ingen sekretess begärd";
}

/** Avtalets läge. Äldre ärenden saknar state och får det av vad kunden gjorde. */
export const ndaState = (c: Confidentiality | null | undefined): NdaState | null =>
  c?.state ?? (c?.status === "accepted" ? "pending" : c?.status === "requested" ? "requested" : null);

/** Lägena går bara framåt ett steg i taget: Begärt, Inväntar godkännande, Giltigt. */
export const canSetNdaState = (c: Confidentiality | null | undefined, to: unknown): to is NdaState => {
  const from = ndaState(c);
  return (from === "requested" && to === "pending") || (from === "pending" && to === "valid");
};

/** Svenskt organisationsnummer som NNNNNN-NNNN, annars null. */
export function cleanOrgNumber(v: string | null | undefined): string | null {
  const d = (v || "").replace(/[\s-]/g, "");
  return /^\d{10}$/.test(d) ? `${d.slice(0, 6)}-${d.slice(6)}` : null;
}

const escHtml = (t: string) => t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
/** Avtalstexten (rubriker med #, punktlistor med -, **fetstil**) som säker HTML för formulär, ärendevy och mejl. */
export function agreementToHtml(text: string): string {
  const out: string[] = [];
  let list = false, para: string[] = [];
  const inline = (t: string) => escHtml(t).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  const flush = () => { if (para.length) { out.push(`<p>${para.join("<br>")}</p>`); para = []; } if (list) { out.push("</ul>"); list = false; } };
  for (const raw of text.replace(/\r\n/g, "\n").split("\n")) {
    const line = raw.trim();
    const h = /^(#{1,3})\s+(.*)$/.exec(line);
    if (!line || /^-{3,}$/.test(line)) { flush(); continue; }
    if (h) { flush(); const n = h[1].length + 2; out.push(`<h${n}>${inline(h[2])}</h${n}>`); continue; }
    if (line.startsWith("- ")) { if (!list) { flush(); out.push("<ul>"); list = true; } out.push(`<li>${inline(line.slice(2))}</li>`); continue; }
    if (list) flush();
    para.push(inline(line));
  }
  flush();
  return out.join("");
}

export type IntakeResult = { ok: true; intake: StoredIntake } | { ok: false; status: 400 | 409; error: string };

/**
 * Avgör vad som sparas. Digitalt godkännande kräver att Thomas har slagit på det, att just den
 * aktuella versionen godkänns och att organisationsnummer, befattning och behörighet är angivna.
 * Annars kan avtalet bara önskas. Sekretess är alltid frivilligt.
 */
export function resolveIntake(input: IntakeInput, agreementText: string | null | undefined, now: Date, active = false): IntakeResult {
  const answers = {} as Record<IntakeKey, string>;
  for (const q of INTAKE_QUESTIONS) {
    const v = input[q.key];
    if (!v || !q.options.some(([o]) => o === v)) return { ok: false, status: 400, error: "Besvara alla frågor om uppdraget." };
    answers[q.key] = v;
  }
  const text = (agreementText || "").trim();
  const at = now.toISOString();
  const want = input.confidentiality;
  if (want !== "accepted" && want !== "requested") return { ok: true, intake: { ...answers, confidentiality: { status: "none", at, version: null, text: null } } };
  const digital = !!text && active;
  if (want === "requested") {
    if (digital) return { ok: false, status: 409, error: "Sekretessavtalet kan nu godkännas direkt i formuläret. Läs texten och godkänn." };
    return { ok: true, intake: { ...answers, confidentiality: { status: "requested", at, version: null, text: null, state: "requested", state_at: at } } };
  }
  if (!digital) return { ok: false, status: 409, error: "Sekretessavtalet kan inte godkännas digitalt just nu. Ladda om sidan och försök igen." };
  const version = agreementVersion(text);
  if (input.version !== version) return { ok: false, status: 409, error: "Sekretessavtalet har uppdaterats. Läs den aktuella texten och godkänn igen." };
  const org_number = cleanOrgNumber(input.org_number);
  if (!org_number) return { ok: false, status: 400, error: "Ange organisationsnummer med tio siffror." };
  const title = (input.title || "").trim().slice(0, 120);
  if (!title) return { ok: false, status: 400, error: "Ange er befattning." };
  if (input.authority !== true) return { ok: false, status: 400, error: "Bekräfta att ni har behörighet att ingå avtalet för företaget." };
  return { ok: true, intake: { ...answers, confidentiality: { status: "accepted", at, version, text, org_number, title, authority: true, state: "pending", state_at: at } } };
}
