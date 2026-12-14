import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { ChevronDown, ChevronRight, Copy, History, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { REGISTER_LISTS, SALES_STATUSES, companyRoles, matchesRole, matchesSalesStatus, salesStatusLabel, uniqueEmails, type ListState, type RegisterList, type RoleFilter } from "@/lib/companyRegister";

type Level = "premium" | "basic" | "hidden";
export interface RegisterCompany {
  id: string; name: string; partner_slug: string | null; vendor_slug: string | null; is_partner: boolean; is_isv: boolean;
  partner_sales_status: string; isv_sales_status: string; website: string | null; note: string | null;
  partner_level: Level | null; partner_verified: boolean | null; partner_verified_at: string | null;
  isv_level: Level | null; isv_verified: boolean | null; isv_verified_at: string | null;
}
export interface RegisterContact {
  id: string; company_id: string; contact_name: string; email: string | null; phone: string | null; title: string | null; linkedin: string | null; note: string | null;
  lists: Record<RegisterList, ListState>;
}
interface HistoryRow { id: string; created_at: string; template_name: string; subject: string | null; status: string }
interface Props { token: string | null; onSessionExpired: () => void }

const selectClass = "h-10 w-full rounded-md border border-input bg-background px-3 text-base sm:text-sm";
const PARTNER_LEVELS: Record<Level, string> = { premium: "Premium", basic: "Grundprofil", hidden: "Ej publicerad" };
const ISV_LEVELS: Record<Level, string> = { premium: "ISV Presence", basic: "Grundkort", hidden: "Ej publicerad" };
const ROLE_FILTERS: { id: RoleFilter; label: string }[] = [{ id: "all", label: "Alla" }, { id: "partner", label: "Solution Partners" }, { id: "isv", label: "ISV:er" }, { id: "other", label: "Övriga" }];
const STATUS_TEXT: Record<string, string> = { sent: "Skickat", delivered: "Levererat", failed: "Misslyckades", bounced: "Studsade", pending: "Påbörjat", complained: "Klagomål", suppressed: "Spärrat" };
const emptyContact = { contact_name: "", email: "", phone: "", title: "", linkedin: "", note: "" };
const day = (iso: string | null) => (iso ? iso.slice(0, 10) : "");

export default function RedaktionRegister({ token, onSessionExpired }: Props) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState(""), [role, setRole] = useState<RoleFilter>("all"), [status, setStatus] = useState("all");
  const [open, setOpen] = useState<string | null>(null), [busy, setBusy] = useState("");
  const [draft, setDraft] = useState<Partial<RegisterCompany> | null>(null);
  const [newCompany, setNewCompany] = useState<{ name: string; is_partner: boolean; is_isv: boolean } | null>(null);
  const [contactForm, setContactForm] = useState<(typeof emptyContact & { id?: string; company_id: string }) | null>(null);
  const [confirm, setConfirm] = useState<{ title: string; text: string; run: () => Promise<void> } | null>(null);
  const [history, setHistory] = useState<{ contact: RegisterContact; rows: HistoryRow[] | null } | null>(null);

  const call = async (body: Record<string, unknown>) => {
    const { data, error } = await supabase.functions.invoke("manage-register", { body: { ...body, token } });
    const ctx = (error as { context?: Response } | null)?.context;
    if (ctx?.status === 401) { onSessionExpired(); throw new Error("Sessionen har gått ut."); }
    if (error) { let message = ""; try { message = (await ctx?.json())?.error ?? ""; } catch { message = ""; } throw new Error(message || "Det gick inte att genomföra ändringen."); }
    return data;
  };
  const { data, isLoading, isError } = useQuery({ queryKey: ["company-register", token], enabled: !!token, queryFn: () => call({ action: "list" }) as Promise<{ companies: RegisterCompany[]; contacts: RegisterContact[] }> });
  const act = async (key: string, body: Record<string, unknown>, done?: string) => {
    setBusy(key);
    try { await call(body); await queryClient.invalidateQueries({ queryKey: ["company-register"] }); if (done) toast.success(done); return true; }
    catch (e) { toast.error(e instanceof Error ? e.message : "Det gick inte att genomföra ändringen."); return false; }
    finally { setBusy(""); }
  };

  const byCompany = useMemo(() => {
    const map = new Map<string, RegisterContact[]>();
    for (const k of data?.contacts ?? []) map.set(k.company_id, [...(map.get(k.company_id) ?? []), k]);
    return map;
  }, [data]);
  const companies = useMemo(() => data?.companies ?? [], [data]);
  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return companies.filter((c) => matchesRole(c, role) && matchesSalesStatus(c, status, role) && (!q || c.name.toLowerCase().includes(q)
      || (byCompany.get(c.id) ?? []).some((k) => [k.contact_name, k.email, k.phone, k.title].some((v) => (v || "").toLowerCase().includes(q)))));
  }, [companies, byCompany, search, role, status]);
  const visibleContacts = useMemo(() => visible.flatMap((c) => byCompany.get(c.id) ?? []), [visible, byCompany]);
  const emails = useMemo(() => uniqueEmails(visibleContacts), [visibleContacts]);

  const toggle = (c: RegisterCompany) => { if (open === c.id) { setOpen(null); setDraft(null); } else { setOpen(c.id); setDraft({ ...c }); } };
  const saveCompany = (c: RegisterCompany) => act(`company:${c.id}`, { action: "save_company", id: c.id, name: draft?.name ?? c.name, is_partner: !!draft?.is_partner, is_isv: !!draft?.is_isv,
    partner_sales_status: draft?.partner_sales_status ?? c.partner_sales_status, isv_sales_status: draft?.isv_sales_status ?? c.isv_sales_status, website: draft?.website ?? "", note: draft?.note ?? "" }, "Företaget är sparat.");
  const copyEmails = async () => {
    if (!emails.length) { toast.error("Inga e-postadresser i aktuellt filter."); return; }
    try { await navigator.clipboard.writeText(emails.join("; ")); toast.success(`${emails.length} e-postadresser kopierade.`); } catch { toast.error("Adresserna kunde inte kopieras."); }
  };
  const showHistory = async (contact: RegisterContact) => {
    setHistory({ contact, rows: null });
    try { const result = await call({ action: "history", contact_id: contact.id }); setHistory({ contact, rows: result.rows ?? [] }); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Historiken kunde inte hämtas."); setHistory(null); }
  };

  if (!token) return null;
  if (isLoading) return <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Hämtar registret</p>;
  if (isError || !data) return <p className="text-sm text-destructive">Registret kunde inte hämtas. Ladda om sidan och försök igen.</p>;

  return (
    <section className="space-y-4" aria-label="Huvudregister">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[14rem] flex-1"><Label htmlFor="register-search">Sök företag eller person</Label><Input id="register-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Namn, e-post, telefon eller titel" /></div>
        <div className="w-48"><Label htmlFor="register-status">Säljstatus</Label>
          <select id="register-status" className={selectClass} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">Alla</option>{SALES_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select></div>
        <Button variant="outline" onClick={copyEmails}><Copy className="mr-2 h-4 w-4" />Kopiera e-postadresser</Button>
        <Button onClick={() => setNewCompany({ name: "", is_partner: false, is_isv: false })}><Plus className="mr-2 h-4 w-4" />Nytt företag</Button>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrera på roll">
        {ROLE_FILTERS.map((f) => <Button key={f.id} size="sm" variant={role === f.id ? "default" : "outline"} aria-pressed={role === f.id} onClick={() => setRole(f.id)}>{f.label} ({companies.filter((c) => matchesRole(c, f.id)).length})</Button>)}
      </div>
      <p className="text-sm text-muted-foreground" data-testid="register-count">{visible.length} företag och {visibleContacts.length} kontaktpersoner i aktuellt filter, {emails.length} med e-post</p>

      <ul className="divide-y rounded-md border bg-card">
        {visible.map((c) => {
          const roles = companyRoles(c), people = byCompany.get(c.id) ?? [], isOpen = open === c.id;
          return (
            <li key={c.id}>
              <button type="button" onClick={() => toggle(c)} aria-expanded={isOpen} className="flex w-full flex-wrap items-center gap-2 p-3 text-left hover:bg-muted">
                {isOpen ? <ChevronDown className="h-4 w-4 shrink-0" /> : <ChevronRight className="h-4 w-4 shrink-0" />}
                <span className="font-medium">{c.name}</span>
                {roles.partner && <Badge variant="secondary">Solution Partner{c.partner_level ? `: ${PARTNER_LEVELS[c.partner_level]}` : ""} · {salesStatusLabel(c.partner_sales_status)}</Badge>}
                {roles.isv && <Badge variant="outline">ISV{c.isv_level ? `: ${ISV_LEVELS[c.isv_level]}` : ""} · {salesStatusLabel(c.isv_sales_status)}</Badge>}
                <span className="ml-auto text-sm text-muted-foreground">{people.length} {people.length === 1 ? "kontakt" : "kontakter"}</span>
              </button>
              {isOpen && draft && (
                <div className="space-y-5 border-t bg-muted/30 p-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    {([["partner", "Solution Partner", c.partner_slug, c.partner_level, c.partner_verified, c.partner_verified_at, PARTNER_LEVELS, "is_partner", "partner_sales_status"],
                      ["isv", "ISV", c.vendor_slug, c.isv_level, c.isv_verified, c.isv_verified_at, ISV_LEVELS, "is_isv", "isv_sales_status"]] as const).map(([key, label, slug, level, verified, verifiedAt, levels, flag, statusField]) => {
                      const active = Boolean(slug || draft[flag]);
                      return (
                        <fieldset key={key} className="space-y-3 rounded-md border bg-background p-3">
                          <legend className="px-1 text-sm font-semibold">{label}</legend>
                          <label className="flex items-center gap-2 text-sm"><Checkbox checked={active} disabled={!!slug} onCheckedChange={(v) => setDraft({ ...draft, [flag]: v === true })} />Företaget är {label}{slug ? " (finns på sajten)" : ""}</label>
                          {active && <>
                            {slug && level ? (
                              <div><Label htmlFor={`${key}-level-${c.id}`}>Nivå på sajten</Label>
                                <select id={`${key}-level-${c.id}`} className={selectClass} value={level} disabled={busy === `level:${c.id}`}
                                  onChange={(e) => { const next = e.target.value as Level; setConfirm({ title: `Ändra nivå för ${c.name}?`, text: `Nivån ändras från ${levels[level]} till ${levels[next]}. Det påverkar direkt vad besökare ser på sajten.`, run: async () => { await act(`level:${c.id}`, { action: "set_level", id: c.id, role: key, level: next }, "Nivån är ändrad."); } }); }}>
                                  {(Object.keys(levels) as Level[]).map((l) => <option key={l} value={l}>{levels[l]}</option>)}
                                </select>
                                <p className="mt-1 text-xs text-muted-foreground">{verified ? `Verifierad av d365.se${verifiedAt ? ` ${day(verifiedAt)}` : ""}` : "Inte verifierad"}. Verifiering ändras i {key === "partner" ? "Partnerprofiler" : "ISV-katalogen"}.</p>
                              </div>
                            ) : <p className="text-xs text-muted-foreground">Företaget har ingen post på sajten för den här rollen.</p>}
                            <div><Label htmlFor={`${key}-status-${c.id}`}>Säljstatus</Label>
                              <select id={`${key}-status-${c.id}`} className={selectClass} value={draft[statusField] ?? "ej_kontaktad"} onChange={(e) => setDraft({ ...draft, [statusField]: e.target.value })}>
                                {SALES_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                              </select></div>
                          </>}
                        </fieldset>
                      );
                    })}
                  </div>
                  <div className="grid gap-3 md:grid-cols-2">
                    {!c.partner_slug && !c.vendor_slug && <div><Label htmlFor={`name-${c.id}`}>Företagsnamn</Label><Input id={`name-${c.id}`} value={draft.name ?? ""} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></div>}
                    <div><Label htmlFor={`web-${c.id}`}>Webbplats</Label><Input id={`web-${c.id}`} value={draft.website ?? ""} onChange={(e) => setDraft({ ...draft, website: e.target.value })} placeholder="https://" /></div>
                    <div className="md:col-span-2"><Label htmlFor={`note-${c.id}`}>Anteckning</Label><Textarea id={`note-${c.id}`} rows={2} value={draft.note ?? ""} onChange={(e) => setDraft({ ...draft, note: e.target.value })} /></div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button onClick={() => saveCompany(c)} disabled={busy === `company:${c.id}`}>Spara företaget</Button>
                    {!c.partner_slug && !c.vendor_slug && people.length === 0 && <Button variant="outline" onClick={() => setConfirm({ title: `Ta bort ${c.name}?`, text: "Företaget tas bort ur registret.", run: async () => { if (await act(`company:${c.id}`, { action: "delete_company", id: c.id }, "Företaget är borttaget.")) setOpen(null); } })}><Trash2 className="mr-2 h-4 w-4" />Ta bort företaget</Button>}
                  </div>

                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold">Kontaktpersoner ({people.length})</h3>
                      <Button size="sm" variant="outline" onClick={() => setContactForm({ ...emptyContact, company_id: c.id })}><Plus className="mr-2 h-4 w-4" />Ny kontaktperson</Button>
                    </div>
                    {people.length === 0 && <p className="text-sm text-muted-foreground">Inga kontaktpersoner ännu.</p>}
                    <ul className="space-y-2">
                      {people.map((k) => (
                        <li key={k.id} className="rounded-md border bg-background p-3" data-testid="register-contact">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0 text-sm">
                              <p className="font-medium">{k.contact_name || "Namn saknas"}{k.title ? <span className="font-normal text-muted-foreground">, {k.title}</span> : null}</p>
                              <p className="break-all text-muted-foreground">{k.email || "E-post saknas"}{k.phone ? ` · ${k.phone}` : ""}</p>
                              {k.linkedin && <a className="text-primary underline" href={k.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>}
                              {k.note && <p className="text-muted-foreground">{k.note}</p>}
                            </div>
                            <div className="flex gap-1">
                              <Button size="sm" variant="ghost" disabled={!k.email} onClick={() => showHistory(k)}><History className="mr-1 h-4 w-4" />Utskick</Button>
                              <Button size="icon" variant="ghost" aria-label={`Ändra ${k.contact_name || k.email}`} onClick={() => setContactForm({ id: k.id, company_id: c.id, contact_name: k.contact_name, email: k.email ?? "", phone: k.phone ?? "", title: k.title ?? "", linkedin: k.linkedin ?? "", note: k.note ?? "" })}><Pencil className="h-4 w-4" /></Button>
                              <Button size="icon" variant="ghost" aria-label={`Ta bort ${k.contact_name || k.email}`} onClick={() => setConfirm({ title: `Ta bort ${k.contact_name || k.email}?`, text: "Personen tas bort ur registret. En prenumeration eller ett eget nej till utskick ligger kvar.", run: async () => { await act(`contact:${k.id}`, { action: "delete_contact", id: k.id }, "Kontakten är borttagen."); } })}><Trash2 className="h-4 w-4" /></Button>
                            </div>
                          </div>
                          {k.email && (
                            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                              {REGISTER_LISTS.filter((l) => (l.needs === "partner" ? roles.partner : roles.isv) || k.lists[l.id] !== "saknas").map((l) => {
                                const state = k.lists[l.id];
                                return <label key={l.id} className="flex items-center gap-2 text-sm">
                                  <Checkbox checked={state === "aktiv"} disabled={state === "sparrad" || busy === `list:${k.id}:${l.id}`} onCheckedChange={(v) => act(`list:${k.id}:${l.id}`, { action: "set_list", contact_id: k.id, list: l.id, on: v === true })} />
                                  {l.label}{state === "sparrad" ? " (har tackat nej)" : state === "pausad" ? " (pausad)" : ""}
                                </label>;
                              })}
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </li>
          );
        })}
        {visible.length === 0 && <li className="p-4 text-sm text-muted-foreground">Inga företag i aktuellt filter.</li>}
      </ul>

      <Dialog open={!!newCompany} onOpenChange={(v) => !v && setNewCompany(null)}>
        <DialogContent><DialogHeader><DialogTitle>Nytt företag</DialogTitle></DialogHeader>
          {newCompany && <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); if (await act("new-company", { action: "save_company", ...newCompany, partner_sales_status: "ej_kontaktad", isv_sales_status: "ej_kontaktad", website: "", note: "" }, "Företaget är tillagt.")) { setSearch(newCompany.name); setNewCompany(null); } }}>
            <div><Label htmlFor="new-company-name">Företagsnamn</Label><Input id="new-company-name" required maxLength={160} value={newCompany.name} onChange={(e) => setNewCompany({ ...newCompany, name: e.target.value })} /></div>
            <label className="flex items-center gap-2 text-sm"><Checkbox checked={newCompany.is_partner} onCheckedChange={(v) => setNewCompany({ ...newCompany, is_partner: v === true })} />Solution Partner</label>
            <label className="flex items-center gap-2 text-sm"><Checkbox checked={newCompany.is_isv} onCheckedChange={(v) => setNewCompany({ ...newCompany, is_isv: v === true })} />ISV</label>
            <p className="text-xs text-muted-foreground">Företaget läggs bara i registret. Det skapar ingen profil på sajten.</p>
            <Button type="submit" disabled={busy === "new-company"}>Lägg till</Button>
          </form>}
        </DialogContent>
      </Dialog>

      <Dialog open={!!contactForm} onOpenChange={(v) => !v && setContactForm(null)}>
        <DialogContent><DialogHeader><DialogTitle>{contactForm?.id ? "Ändra kontaktperson" : "Ny kontaktperson"}</DialogTitle></DialogHeader>
          {contactForm && <form className="grid gap-3 sm:grid-cols-2" onSubmit={async (e) => { e.preventDefault(); if (await act("contact-form", { action: "save_contact", ...contactForm }, "Kontakten är sparad.")) setContactForm(null); }}>
            <div><Label htmlFor="contact-name">Namn</Label><Input id="contact-name" maxLength={120} value={contactForm.contact_name} onChange={(e) => setContactForm({ ...contactForm, contact_name: e.target.value })} /></div>
            <div><Label htmlFor="contact-title">Titel</Label><Input id="contact-title" maxLength={120} value={contactForm.title} onChange={(e) => setContactForm({ ...contactForm, title: e.target.value })} /></div>
            <div><Label htmlFor="contact-email">E-post</Label><Input id="contact-email" type="email" maxLength={255} value={contactForm.email} onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })} /></div>
            <div><Label htmlFor="contact-phone">Telefon</Label><Input id="contact-phone" maxLength={40} value={contactForm.phone} onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })} /></div>
            <div className="sm:col-span-2"><Label htmlFor="contact-linkedin">LinkedIn</Label><Input id="contact-linkedin" maxLength={300} placeholder="https://" value={contactForm.linkedin} onChange={(e) => setContactForm({ ...contactForm, linkedin: e.target.value })} /></div>
            <div className="sm:col-span-2"><Label htmlFor="contact-note">Anteckning</Label><Textarea id="contact-note" rows={2} maxLength={1000} value={contactForm.note} onChange={(e) => setContactForm({ ...contactForm, note: e.target.value })} /></div>
            <p className="text-xs text-muted-foreground sm:col-span-2">Ange namn eller e-post. Att spara en kontakt lägger inte personen på någon utskickslista.</p>
            <Button type="submit" className="sm:col-span-2" disabled={busy === "contact-form"}>Spara</Button>
          </form>}
        </DialogContent>
      </Dialog>

      <Dialog open={!!history} onOpenChange={(v) => !v && setHistory(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto"><DialogHeader><DialogTitle>Utskick till {history?.contact.contact_name || history?.contact.email}</DialogTitle></DialogHeader>
          {history?.rows === null && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Hämtar historik</p>}
          {history?.rows?.length === 0 && <p className="text-sm text-muted-foreground">Inga utskick från sajten är loggade för adressen.</p>}
          {!!history?.rows?.length && <ul className="divide-y text-sm">{history.rows.map((r) => <li key={r.id} className="py-2"><p className="font-medium">{r.subject || r.template_name}</p><p className="text-muted-foreground">{day(r.created_at)} · {STATUS_TEXT[r.status] ?? r.status}</p></li>)}</ul>}
          <p className="text-xs text-muted-foreground">Här visas mejl som sajten har skickat. Mejl från ditt eget mejlprogram, till exempel ett hämtat mejlunderlag, syns inte.</p>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!confirm} onOpenChange={(v) => !v && setConfirm(null)}>
        <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{confirm?.title}</AlertDialogTitle><AlertDialogDescription>{confirm?.text}</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Avbryt</AlertDialogCancel><AlertDialogAction onClick={() => { const run = confirm?.run; setConfirm(null); void run?.(); }}>Fortsätt</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
