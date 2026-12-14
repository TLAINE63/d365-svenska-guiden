import { useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, CircleDashed, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  contactDone, contactLineError, contactListRows, normalizeContactLine, registerSuggestions,
  type CampaignRow, type ContactLineValues, type ContactListFilter, type ContactListSort,
} from "@/lib/isvOffer";

interface Props { rows: CampaignRow[]; call: (body: Record<string, unknown>) => Promise<unknown>; onChanged: () => Promise<unknown> | void }
const select = "h-10 rounded-md border border-input bg-background px-3 text-base sm:text-sm";
const same = (a: ContactLineValues, b: ContactLineValues) => a.name === b.name && a.title === b.title && a.email === b.email && a.linkedin === b.linkedin;
const FIELDS: { key: keyof ContactLineValues; label: string; type: string; max: number }[] = [
  { key: "name", label: "Namn", type: "text", max: 120 },
  { key: "title", label: "Befattning", type: "text", max: 120 },
  { key: "email", label: "E-post", type: "email", max: 255 },
  { key: "linkedin", label: "LinkedIn", type: "text", max: 300 },
];

/** En kontakt på en rad. Sparas när man lämnar raden eller trycker Enter; ingen spara-knapp behövs. */
function ContactLine({ vendor, initial, requireIdentity, onSave, onDelete, autoFocus }: {
  vendor: string; initial: ContactLineValues; requireIdentity?: boolean; autoFocus?: boolean;
  onSave: (v: ContactLineValues) => Promise<void>; onDelete?: () => void;
}) {
  const [v, setV] = useState(initial);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState("");
  const saved = useRef(initial);
  const initialKey = JSON.stringify(initial);
  // Nya uppgifter från servern tas in bara när raden inte har osparade ändringar.
  useEffect(() => { setV((cur) => (same(cur, saved.current) ? initial : cur)); saved.current = initial; }, [initialKey]); // eslint-disable-line react-hooks/exhaustive-deps

  async function save() {
    if (state === "saving") return;
    const next = normalizeContactLine(v);
    if (same(next, saved.current)) { setV(next); if (state === "error") { setState("idle"); setError(""); } return; }
    const problem = contactLineError(next, { requireIdentity });
    if (problem) { setError(problem); setState("error"); return; }
    setState("saving"); setError("");
    try { await onSave(next); saved.current = next; setV(next); setState("saved"); }
    catch (e) { const m = (e as Error).message; if (m === "401") return; setError(m || "Kunde inte sparas."); setState("error"); }
  }

  return (
    <div data-contact-line onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) void save(); }} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void save(); } }}>
      <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-[1fr_1fr_1.4fr_1fr_6.5rem] md:items-center">
        {FIELDS.map((f, i) => (
          <Input key={f.key} type={f.type} value={v[f.key]} maxLength={f.max} placeholder={f.label} aria-label={`${f.label} för ${vendor}`} autoFocus={autoFocus && i === 0}
            aria-invalid={state === "error" || undefined} onChange={(e) => { setV({ ...v, [f.key]: e.target.value }); if (state === "saved") setState("idle"); }} />
        ))}
        <div className="flex items-center justify-between gap-2 text-sm" aria-live="polite">
          <span className={state === "saved" ? "text-accent" : "text-muted-foreground"}>{state === "saving" ? "Sparar…" : state === "saved" ? "Sparat" : ""}</span>
          {onDelete && <button type="button" onClick={onDelete} aria-label={`Ta bort kontakten hos ${vendor}`} className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-destructive"><Trash2 className="h-4 w-4" /></button>}
        </div>
      </div>
      {error && <p className="mt-1 text-sm text-destructive" role="alert">{error}</p>}
    </div>
  );
}

function VendorContacts({ row, call, onChanged, onTouched }: { row: CampaignRow; call: Props["call"]; onChanged: Props["onChanged"]; onTouched: (slug: string, wasDone: boolean) => void }) {
  const [drafts, setDrafts] = useState<string[]>([]);
  const done = contactDone(row);
  const touch = () => onTouched(row.vendor_slug, done);
  const main: ContactLineValues = { name: row.contact?.name ?? "", title: row.details?.contact_title ?? "", email: row.contact?.email ?? "", linkedin: row.details?.contact_linkedin ?? "" };
  const inherited = row.contact && row.contact.source !== "Leverantörskontakt" ? row.contact.source : "";
  const suggestions = registerSuggestions(row);
  const [adding, setAdding] = useState("");
  // En registerperson med e-post blir första kontakt när leverantören saknar egen, annars ytterligare kontakt.
  async function addSuggestion(c: { id: string; name: string; email: string | null }) {
    if (adding) return; setAdding(c.id); touch();
    try {
      const asMain = Boolean(c.email) && !main.email;
      await call(asMain ? { action: "save_contact", vendor_slug: row.vendor_slug, contact_name: c.name, contact_email: c.email } : { action: "save_extra_contact", vendor_slug: row.vendor_slug, contact_name: c.name, contact_email: c.email ?? "", contact_title: "", contact_linkedin: "" });
      await onChanged();
    } catch { /* förslaget står kvar och kan väljas igen */ } finally { setAdding(""); }
  }
  const body = (v: ContactLineValues) => ({ vendor_slug: row.vendor_slug, contact_name: v.name, contact_email: v.email, contact_title: v.title, contact_linkedin: v.linkedin });

  return (
    <li data-contact-row={row.vendor_slug} className="grid gap-2 border-b border-border py-4 xl:grid-cols-[15rem_1fr] xl:gap-4">
      <div className="min-w-0">
        <p className="flex items-center gap-2 font-semibold">
          {done ? <CheckCircle2 className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" /> : <CircleDashed className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
          <span className="min-w-0 break-words">{row.vendor_name}</span>
        </p>
        <p className="text-sm text-muted-foreground">
          {done ? "Klar" : "E-post saknas"} · {row.products.length} {row.products.length === 1 ? "produkt" : "produkter"}
          {row.website && <> · <a className="underline" href={row.website} target="_blank" rel="noopener noreferrer">Webbplats</a></>}
        </p>
      </div>
      <div className="space-y-2">
        <ContactLine vendor={row.vendor_name} initial={main} onSave={async (v) => { touch(); await call({ action: "save_contact", ...body(v) }); await onChanged(); }} />
        {inherited && <p className="text-sm text-muted-foreground">Hämtad från: {inherited}.</p>}
        {(row.extra_contacts ?? []).map((c) => (
          <ContactLine key={c.id} vendor={row.vendor_name} requireIdentity initial={{ name: c.name ?? "", title: c.title ?? "", email: c.email ?? "", linkedin: c.linkedin ?? "" }}
            onSave={async (v) => { await call({ action: "save_extra_contact", id: c.id, ...body(v) }); await onChanged(); }}
            onDelete={async () => { if (!window.confirm(`Ta bort ${c.name || c.email || "kontakten"} hos ${row.vendor_name}?`)) return; touch(); try { await call({ action: "delete_extra_contact", vendor_slug: row.vendor_slug, id: c.id }); await onChanged(); } catch { /* raden står kvar och kan tas bort igen */ } }} />
        ))}
        {drafts.map((id) => (
          <ContactLine key={id} vendor={row.vendor_name} autoFocus initial={{ name: "", title: "", email: "", linkedin: "" }}
            onSave={async (v) => { touch(); await call({ action: "save_extra_contact", ...body(v) }); await onChanged(); setDrafts((d) => d.filter((x) => x !== id)); }}
            onDelete={() => setDrafts((d) => d.filter((x) => x !== id))} />
        ))}
        {suggestions.length > 0 && (
          <div data-register-suggestions className="rounded-md border border-border bg-muted/40 p-3">
            <p className="text-sm font-medium">I kontaktregistret ({suggestions.length})</p>
            <ul className="mt-1 divide-y divide-border">
              {suggestions.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-1.5 text-sm">
                  <span className="min-w-0 break-words">{[c.name, c.email || "e-post saknas", c.phone].filter(Boolean).join(" · ")}</span>
                  <Button variant="outline" size="sm" disabled={Boolean(adding)} aria-label={`Lägg till ${c.name || c.email} som kontakt hos ${row.vendor_name}`} onClick={() => void addSuggestion(c)}>{adding === c.id ? "Lägger till…" : "Lägg till"}</Button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <button type="button" className="inline-flex items-center gap-1 text-sm text-primary underline" onClick={() => { touch(); setDrafts((d) => [...d, `${Date.now()}-${d.length}`]); }}>
          <Plus className="h-3.5 w-3.5" />Fler kontakter hos {row.vendor_name}
        </button>
      </div>
    </li>
  );
}

/**
 * Snabbregistrering av kontakter för ISV-kampanjen: en rad per leverantör att fylla i direkt, utan att öppna kortet.
 * Uppgifterna är interna och inget mejl skickas härifrån.
 */
export default function IsvContactQuickList({ rows, call, onChanged }: Props) {
  const [filter, setFilter] = useState<ContactListFilter>("saknas");
  const [sort, setSort] = useState<ContactListSort>("namn");
  const [search, setSearch] = useState("");
  // Läget när raden först ändrades: raden ligger kvar på sin plats tills urvalet byts.
  const [frozen, setFrozen] = useState<Map<string, boolean>>(new Map());
  const reset = () => setFrozen(new Map());
  const doneCount = rows.filter(contactDone).length;
  const shown = useMemo(() => contactListRows(rows, { filter, sort, search, frozen }), [rows, filter, sort, search, frozen]);
  const FILTERS: { id: ContactListFilter; label: string; count: number }[] = [
    { id: "saknas", label: "Ej klara", count: rows.length - doneCount },
    { id: "klara", label: "Klara", count: doneCount },
    { id: "alla", label: "Alla", count: rows.length },
  ];

  return (
    <section data-contact-quicklist aria-label="Snabbregistrera kontakter" className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold">Snabbregistrera kontakter</h3>
        <p className="text-sm text-muted-foreground">
          <strong className="text-foreground">{doneCount} av {rows.length} leverantörer är klara.</strong> Fyll i direkt på raden: uppgifterna sparas när du går vidare till nästa rad eller trycker Enter. En leverantör är klar när den första kontakten har e-postadress. Uppgifterna är interna och inget mejl skickas härifrån. Varje kontakt med e-postadress blir mottagare av ISV-månadsbrevet.
        </p>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1 text-sm">Sök<Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Företag, namn eller e-post" className="w-60" /></label>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Visa">
          {FILTERS.map((f) => (
            <Button key={f.id} variant={filter === f.id ? "default" : "outline"} aria-pressed={filter === f.id} onClick={() => { setFilter(f.id); reset(); }}>{f.label} ({f.count})</Button>
          ))}
        </div>
        <label className="grid gap-1 text-sm">Sortering
          <select className={select} value={sort} onChange={(e) => { setSort(e.target.value as ContactListSort); reset(); }}>
            <option value="namn">Företag A–Ö</option>
            <option value="saknas_forst">Ej klara först</option>
            <option value="klara_forst">Klara först</option>
          </select>
        </label>
      </div>
      <ul className="border-t border-border">
        {shown.map((r) => <VendorContacts key={r.vendor_slug} row={r} call={call} onChanged={onChanged}
          onTouched={(slug, wasDone) => setFrozen((m) => (m.has(slug) ? m : new Map(m).set(slug, wasDone)))} />)}
        {!shown.length && <li className="py-4 text-muted-foreground">{filter === "saknas" && !search ? "Alla leverantörer har en kontakt med e-postadress." : "Inga leverantörer matchar urvalet."}</li>}
      </ul>
    </section>
  );
}
