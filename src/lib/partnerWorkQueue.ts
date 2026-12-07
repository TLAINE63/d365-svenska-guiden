/**
 * Redaktionens arbetskö för publicerade partnerprofiler. Samlar bara avvikelser som redan räknas fram på
 * annat håll (aktualitet, textkontroll, kontaktväg, intervallregel och avtryck av senaste publicering), så
 * att kön aldrig får en egen sanning. Läser bara; inga uppgifter ändras och inget lagras.
 */
import { changedFields } from "./partnerFingerprint.mjs";
import { partnerFacts, unsupportedClaims, type HeroCopy } from "./editorialCopyCheck";
import { freshnessRows } from "./partnerFreshness";
import { hasContactRoute, NO_CONFIRMED_CONTACT_ROUTE } from "./partnerContactRoute";
import { segmentRangeIssues } from "./segmentRange";

export type QueueIssueKind = "andrad-efter-verifiering" | "dold-text" | "saknar-kontaktvag" | "intervallfel" | "ej-publicerat";

export interface QueueIssue { kind: QueueIssueKind; label: string; detail: string; action: string }
export interface QueueRow { slug: string; name: string; issues: QueueIssue[] }

export const QUEUE_KIND_LABELS: Record<QueueIssueKind, string> = {
  "ej-publicerat": "Ändrat sedan publicering",
  "andrad-efter-verifiering": "Ändrad efter verifiering",
  "dold-text": "Dold redaktionell text",
  "saknar-kontaktvag": "Saknar kontaktväg",
  intervallfel: "Intervallfel",
};

interface LivePartner { slug: string; name: string; product_filters?: unknown; [field: string]: unknown }
interface AdminPartner { id: string; name: string; slug?: string; information_status?: string | null; information_verified_at?: string | null; partner_updated_at?: string | null }

export interface WorkQueueInput {
  /** Publicerade profiler med registrets aktuella uppgifter. */
  live: LivePartner[];
  /** Redaktionens partnerlista, för verifieringsdatum och partnerns senaste egna uppdatering. */
  admin: AdminPartner[];
  /** Avtryck per partner från senaste publicering; null när avtrycket inte gick att läsa. */
  published: Record<string, Record<string, string>> | null;
  /** d365.se:s redaktionella inledningstexter per partner. */
  copy: Record<string, HeroCopy | undefined>;
  blockedContact?: readonly string[];
}

const DIMENSION = { companySize: "Kundstorlek", revenue: "Kundens omsättning" } as const;
const PROBLEM = { lucka: "valet har en lucka", "okant-varde": "okänt värde" } as const;

export function buildWorkQueue({ live, admin, published, copy, blockedContact = NO_CONFIRMED_CONTACT_ROUTE }: WorkQueueInput): QueueRow[] {
  const needsCheck = new Map(freshnessRows(admin, "needs_check").filter((r) => r.needsCheck).map((r) => [r.id, r]));
  const adminBySlug = new Map(admin.filter((p) => p.slug).map((p) => [p.slug as string, p]));
  const rows = new Map<string, QueueRow>();
  const add = (slug: string, name: string, issue: QueueIssue) => {
    if (!rows.has(slug)) rows.set(slug, { slug, name, issues: [] });
    rows.get(slug)!.issues.push(issue);
  };

  for (const p of live) {
    if (published) {
      const before = published[p.slug];
      if (!before) add(p.slug, p.name, { kind: "ej-publicerat", label: QUEUE_KIND_LABELS["ej-publicerat"], detail: "Profilen finns inte i den publicerade versionen ännu.", action: "Publicera sajten" });
      else {
        const fields = changedFields(before, p) as string[];
        if (fields.length) add(p.slug, p.name, { kind: "ej-publicerat", label: QUEUE_KIND_LABELS["ej-publicerat"], detail: fields.join(", "), action: "Publicera sajten" });
      }
    }
    const fresh = needsCheck.get(adminBySlug.get(p.slug)?.id ?? "");
    if (fresh) add(p.slug, p.name, { kind: "andrad-efter-verifiering", label: QUEUE_KIND_LABELS["andrad-efter-verifiering"], detail: `Partnern uppdaterade ${fresh.partnerUpdatedAt}, verifierad ${fresh.verifiedAt ?? "aldrig"}.`, action: "Kontrollera och verifiera på nytt" });

    const c = copy[p.slug];
    if (c) {
      const facts = partnerFacts(p);
      const texts = [c.headline, c.intro, ...(c.differentiators || []), ...(c.questions || [])].filter(Boolean) as string[];
      const reasons = [...new Set(texts.flatMap((t) => unsupportedClaims(t, facts)))];
      if (reasons.length) add(p.slug, p.name, { kind: "dold-text", label: QUEUE_KIND_LABELS["dold-text"], detail: reasons.join("; "), action: "Skriv om texten efter partnerns uppgifter" });
    }
    if (!hasContactRoute(p.slug, blockedContact)) add(p.slug, p.name, { kind: "saknar-kontaktvag", label: QUEUE_KIND_LABELS["saknar-kontaktvag"], detail: "Ingen bekräftad mottagare för förfrågningar. Besökare hänvisas till d365.se.", action: "Registrera partnerns kontaktadress" });

    for (const issue of segmentRangeIssues(p.product_filters)) add(p.slug, p.name, { kind: "intervallfel", label: QUEUE_KIND_LABELS.intervallfel, detail: `${DIMENSION[issue.dimension]} för ${issue.product}: ${PROBLEM[issue.problem]}.`, action: "Rätta valet i partnerns uppgifter" });
  }

  if (published) {
    const liveSlugs = new Set(live.map((p) => p.slug));
    for (const slug of Object.keys(published)) if (!liveSlugs.has(slug)) add(slug, adminBySlug.get(slug)?.name ?? slug, { kind: "ej-publicerat", label: QUEUE_KIND_LABELS["ej-publicerat"], detail: "Profilen är avpublicerad men ligger kvar i den publicerade versionen.", action: "Publicera sajten" });
  }
  return [...rows.values()].sort((a, b) => b.issues.length - a.issues.length || a.name.localeCompare(b.name, "sv"));
}
