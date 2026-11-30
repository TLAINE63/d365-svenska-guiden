// Vaam-webhooks: signaturkontroll, fältmappning och CSV-rad. Ren logik utan Deno-beroenden, så den kan testas.

export const VAAM_TOLERANCE_SEC = 300;

function hex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function sameString(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function vaamSign(secret: string, t: string, rawBody: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(`${t}.${rawBody}`))));
}

/** X-Vaam-Signature: t=<unix-sekunder>,v1=<hex>. HMAC-SHA256 av "<t>.<råtext>", max 5 minuters avvikelse åt båda håll. */
export async function vaamSignatureOk(rawBody: string, header: string | null, secret: string, nowSec: number): Promise<boolean> {
  if (!secret || !header) return false;
  let t = "";
  let v1 = "";
  for (const part of header.split(",")) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    const k = part.slice(0, i).trim();
    const v = part.slice(i + 1).trim();
    if (k === "t") t = v;
    else if (k === "v1") v1 = v;
  }
  if (!/^\d{1,12}$/.test(t) || !/^[0-9a-fA-F]{64}$/.test(v1)) return false;
  if (Math.abs(nowSec - Number(t)) > VAAM_TOLERANCE_SEC) return false;
  return sameString(await vaamSign(secret, t, rawBody), v1.toLowerCase());
}

function text(v: unknown): string | null {
  if (typeof v === "string") return v.length ? v.slice(0, 20000) : null;
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  return null;
}
function obj(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

function detailFor(event: string, data: Record<string, unknown>): string | null {
  switch (event) {
    case "linkedin.message.received": return text(data.messageText);
    case "video.watched75": { const p = text(data.completionPercentage); return p ? `${p} %` : null; }
    case "video.conversion": return text(data.conversionType);
    case "form.submitted": return text(data.formTitle);
    case "webhook.step.reached": return text(data.title);
    case "email.sent": return text(data.subject);
    default: return null;
  }
}

export type VaamRow = {
  id: string; event: string; version: number | null; occurred_at: string;
  prospect_id: string | null; prospect_email: string | null; prospect_linkedin: string | null;
  prospect_firstname: string | null; prospect_lastname: string | null; prospect_company: string | null; prospect_jobtitle: string | null;
  enrollment_id: string | null; sequence_id: string | null; sequence_name: string | null;
  detail: string | null; link_url: string | null; thread_link: string | null; reason: string | null;
  raw: unknown;
};

/** Kroppen från Vaam till en rad i vaam_events. null = id, event eller tidpunkt saknas. */
export function vaamRow(body: unknown): VaamRow | null {
  const b = obj(body);
  const id = text(b.id);
  const event = text(b.event);
  const at = typeof b.occurredAt === "string" ? new Date(b.occurredAt) : null;
  if (!id || id.length > 200 || !event || event.length > 200 || !at || isNaN(at.getTime())) return null;
  const p = obj(b.prospect), e = obj(b.enrollment), d = obj(b.data);
  return {
    id, event,
    version: typeof b.version === "number" && Number.isInteger(b.version) ? b.version : null,
    occurred_at: at.toISOString(),
    prospect_id: text(p.id), prospect_email: text(p.email), prospect_linkedin: text(p.linkedinProfileUrl),
    prospect_firstname: text(p.firstname), prospect_lastname: text(p.lastname), prospect_company: text(p.company), prospect_jobtitle: text(p.jobtitle),
    enrollment_id: text(e.id), sequence_id: text(e.sequenceId), sequence_name: text(e.sequenceName),
    detail: detailFor(event, d), link_url: text(d.linkUrl), thread_link: text(d.threadLink), reason: text(d.reason),
    raw: body,
  };
}

export const VAAM_CSV_COLUMNS = ["event_id", "event", "occurred_at", "prospect_id", "prospect_email", "prospect_linkedin", "prospect_firstname", "prospect_lastname", "prospect_company", "prospect_jobtitle", "enrollment_id", "sequence_id", "sequence_name", "detail", "link_url", "thread_link", "reason"];

/** 2026-11-30T09:14:03Z (UTC, utan millisekunder). */
export function vaamIso(ts: string | null | undefined): string {
  const at = ts ? new Date(ts) : null;
  return at && !isNaN(at.getTime()) ? at.toISOString().replace(/\.\d{3}Z$/, "Z") : "";
}

export function vaamCsvRow(r: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const c of VAAM_CSV_COLUMNS) {
    const v = c === "event_id" ? r.id : r[c];
    out[c] = c === "occurred_at" ? vaamIso(v as string) : v === null || v === undefined ? "" : String(v);
  }
  return out;
}
