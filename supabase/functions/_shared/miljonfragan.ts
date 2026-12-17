// Miljonfrågan: gemensamma regler för sidan, Redaktionen och serverfunktionerna.
// Importfri, så att samma kategorier, gränser och procenträkning gäller överallt.

export const MF_CHOICES = ["A", "B", "C", "D"] as const;
export type MfChoice = (typeof MF_CHOICES)[number];

export const MF_CATEGORIES = [
  { value: "erp", label: "Affärssystem (ERP)" },
  { value: "crm", label: "CRM" },
  { value: "ai", label: "AI och agenter" },
  { value: "partnerval", label: "Partnerval" },
  { value: "isv", label: "Tilläggslösningar (ISV)" },
  { value: "behov", label: "Behovsanalys och kravställning" },
  { value: "implementation", label: "Implementation" },
  { value: "ekonomi", label: "Ekonomi och investering" },
  { value: "verksamhet", label: "Verksamhetsutveckling" },
  { value: "forvaltning", label: "Förvaltning och utveckling" },
] as const;
export type MfCategory = (typeof MF_CATEGORIES)[number]["value"];
export const MF_CATEGORY_VALUES = MF_CATEGORIES.map((c) => c.value) as [MfCategory, ...MfCategory[]];

export function mfCategoryLabel(value: string | null | undefined): string {
  return MF_CATEGORIES.find((c) => c.value === value)?.label || "Övrigt";
}

export const MF_STATUSES = ["utkast", "publicerad", "arkiverad"] as const;
export type MfStatus = (typeof MF_STATUSES)[number];

/** Flyttar en fråga till en nollbaserad plats utan att ändra frågan eller dess nummer. */
export function mfMoveQuestion<T extends { id: string }>(questions: readonly T[], id: string, position: number): T[] {
  const from = questions.findIndex((q) => q.id === id);
  const moved = [...questions];
  if (from < 0 || !Number.isInteger(position) || position < 0 || position >= moved.length) return moved;
  const [question] = moved.splice(from, 1);
  moved.splice(position, 0, question);
  return moved;
}

/** Längsta text som ryms i frågerutan respektive en svarsruta. */
export const MF_LIMITS = { question: 160, answer: 70 } as const;

export function mfSlugify(value: string): string {
  return value.toLowerCase().replace(/[åä]/g, "a").replace(/ö/g, "o")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80).replace(/-+$/, "");
}

/**
 * Nätverksdelen av en IP-adress (IPv4 /24, IPv6 /56), så att ingen enskild adress kan härledas.
 * Okänd eller ogiltig adress ger null: då sätts ingen nätverksnyckel alls.
 */
export function mfNetworkKey(ip: string | null | undefined): string | null {
  const value = String(ip || "").trim().toLowerCase();
  const v4 = value.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.\d{1,3}$/);
  if (v4) return `${v4[1]}.${v4[2]}.${v4[3]}.0/24`;
  if (!/^[0-9a-f:]+$/.test(value) || !value.includes(":")) return null;
  const [head, tail = ""] = value.split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  if (value.includes("::") ? left.length + right.length > 7 : left.length !== 8) return null;
  const groups = [...left, ...Array(8 - left.length - right.length).fill("0"), ...right].map((g) => g.padStart(4, "0"));
  if (groups.some((g) => g.length !== 4)) return null;
  return `${groups.slice(0, 3).join(":")}:${groups[3].slice(0, 2)}/56`;
}

export interface MfShare { choice: MfChoice; votes: number; percent: number }

/**
 * Röstfördelning i hela procent som alltid summerar till 100 (största rest).
 * Utan röster är alla andelar 0.
 */
export function voteShares(counts: Partial<Record<MfChoice, number>>): { total: number; shares: MfShare[] } {
  const votes = MF_CHOICES.map((choice) => Math.max(0, Math.floor(Number(counts[choice]) || 0)));
  const total = votes.reduce((sum, n) => sum + n, 0);
  if (!total) return { total: 0, shares: MF_CHOICES.map((choice) => ({ choice, votes: 0, percent: 0 })) };
  const exact = votes.map((n) => (n / total) * 100);
  const percent = exact.map(Math.floor);
  let rest = 100 - percent.reduce((sum, n) => sum + n, 0);
  const order = exact.map((value, i) => ({ i, frac: value - Math.floor(value) })).sort((a, b) => b.frac - a.frac || a.i - b.i);
  for (const { i } of order) { if (rest <= 0) break; percent[i] += 1; rest -= 1; }
  return { total, shares: MF_CHOICES.map((choice, i) => ({ choice, votes: votes[i], percent: percent[i] })) };
}

/** Etikett över en fördjupningslänk: säger vad besökaren kommer till. */
export const MF_LINK_KINDS = ["Artikel", "Guide", "Kostnadsguide", "Verktyg", "Rådgivning"] as const;
export type MfLinkKind = (typeof MF_LINK_KINDS)[number];
/** Högst så här många fördjupningslänkar per fråga. */
export const MF_MAX_LINKS = 4;

/**
 * Gör en inklistrad adress till en sökväg på d365.se. Hela d365.se-adresser godtas och
 * spårningstillägg (utm_ och liknande) tas bort. Andra webbplatser ger null.
 */
export function mfInternalPath(value: string | null | undefined): string | null {
  let raw = String(value || "").trim();
  if (!raw) return null;
  const site = raw.match(/^(?:https?:\/\/)?(?:www\.)?d365\.se(\/.*)?$/i);
  if (site) raw = site[1] || "/";
  if (!/^\/(?!\/)[^\s]*$/.test(raw)) return null;
  const [beforeHash, hash = ""] = raw.split("#");
  const [path, query = ""] = beforeHash.split("?");
  const kept = query.split("&").filter((part) => part && !/^(utm_[^=]*|fbclid|gclid|msclkid)(=|$)/i.test(part));
  return `${path}${kept.length ? `?${kept.join("&")}` : ""}${hash ? `#${hash}` : ""}`.slice(0, 300);
}

/** Frågans nummer som det visas publikt: #001. */
export function mfNumberLabel(number: number | null | undefined): string {
  return number ? `#${String(number).padStart(3, "0")}` : "";
}

/** Delar en textrad i vanliga och fetstilta delar (**fetstil**), så att tecknen aldrig syns i texten. */
export function mfInline(text: string): { text: string; bold: boolean }[] {
  const parts: { text: string; bold: boolean }[] = [];
  const pattern = /\*\*([^*]+)\*\*/g;
  let last = 0;
  for (let match = pattern.exec(text); match; match = pattern.exec(text)) {
    if (match.index > last) parts.push({ text: text.slice(last, match.index), bold: false });
    parts.push({ text: match[1], bold: true });
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last), bold: false });
  return parts.map((part) => ({ ...part, text: part.text.replace(/\*\*/g, "") })).filter((part) => part.text);
}
