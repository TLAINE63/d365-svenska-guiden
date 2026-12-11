import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Copy, Mail, Send, Trash2, Check, X } from "lucide-react";
import { BC_ISV_SOLUTIONS } from "@/data/bcIsvSolutions";
import { formatDateYYYYMMDD } from "@/lib/utils";
import { useIsvVendors } from "@/hooks/useIsvSolutions";

interface Props {
  token: string | null;
  onSessionExpired: () => void;
  onApproved?: () => void;
  contacts?: Record<string, { email: string; vendor: string }>;
}

interface Invitation {
  id: string;
  solution_id: string;
  solution_name: string;
  vendor_name: string | null;
  email: string;
  token: string;
  status: string;
  expires_at: string;
  created_at: string;
  submitted_at: string | null;
}

interface Submission {
  id: string;
  invitation_id: string;
  solution_id: string;
  short_description: string | null;
  what: string | null;
  when_fits: string | null;
  use_cases: string[];
  combos: string[];
  products: string[];
  industries: string[];
  vendor_website: string | null;
  contact_name: string | null;
  contact_email: string | null;
  notes: string | null;
  status: string;
  submitted_at: string;
  kind?: "solution_update" | "new_solution" | "vendor_profile";
  vendor_slug?: string | null;
  payload?: Record<string, any>;
  confirm_information?: boolean;
  request_publication?: boolean;
}

const KIND_LABEL: Record<string, string> = {
  solution_update: "Produktändring",
  new_solution: "Ny produkt",
  vendor_profile: "Leverantörsprofil",
};

const PUBLIC_BASE = "https://www.d365.se";
interface VendorOption { slug: string; name: string; contact_name?: string | null; contact_email?: string | null }
const fmt = formatDateYYYYMMDD;


export default function AdminIsvInvitationsTab({ token, onSessionExpired, onApproved, contacts }: Props) {
  const { toast } = useToast();
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [solutionId, setSolutionId] = useState("");
  const [email, setEmail] = useState("");
  const [vendorName, setVendorName] = useState("");
  const [sendEmail, setSendEmail] = useState(true);
  const [review, setReview] = useState<Submission | null>(null);
  // Hela leverantören är förvalet: en länk räcker för profil, alla produkter och nya produkter.
  const [scope, setScope] = useState<"solution" | "vendor">("vendor");
  const vendors = useIsvVendors();
  // Registrets alla leverantörer (även nyupplagda utan produkter); den öppna listan är reserv tills registret laddats.
  const [registerVendors, setRegisterVendors] = useState<VendorOption[] | null>(null);
  const vendorOptions = useMemo<VendorOption[]>(
    () => (registerVendors || Object.values(vendors).map((v) => ({ slug: v.slug, name: v.name }))).slice().sort((a, b) => a.name.localeCompare(b.name, "sv")),
    [vendors, registerVendors],
  );
  // Ett enda fält: skriv namnet. Finns det i registret används den leverantören, annars läggs en ny upp.
  const [vendorInput, setVendorInput] = useState("");
  const [newVendorWebsite, setNewVendorWebsite] = useState("");
  const typedVendor = vendorInput.trim();
  const matchedVendor = useMemo(
    () => (typedVendor ? vendorOptions.find((v) => v.name.trim().toLowerCase() === typedVendor.toLowerCase()) || null : null),
    [vendorOptions, typedVendor],
  );
  const isNewVendor = scope === "vendor" && !!typedVendor && !matchedVendor;
  const onVendorInput = (value: string) => {
    setVendorInput(value);
    const hit = vendorOptions.find((v) => v.name.trim().toLowerCase() === value.trim().toLowerCase());
    if (hit?.contact_email) setEmail(hit.contact_email);
    if (hit?.contact_name) setVendorName(hit.contact_name);
  };

  // Förifyll leverantör och e-post från sparade kontaktuppgifter i ISV-katalogen
  const selectSolution = (id: string) => {
    setSolutionId(id);
    const sol = BC_ISV_SOLUTIONS.find((s) => s.id === id);
    const c = contacts?.[id];
    setVendorName(c?.vendor || sol?.vendor || "");
    if (c?.email) setEmail(c.email);
  };

  const baseUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/manage-isv-invitations`;
  const apikey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  const authHeaders = () => ({
    Authorization: `Bearer ${token}`,
    apikey,
    "Content-Type": "application/json",
  });

  const load = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch(`${baseUrl}?action=list`, { headers: authHeaders() });
      if (res.status === 401) return onSessionExpired();
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Kunde inte hämta inbjudningar");
      setInvitations(data.invitations || []);
      setSubmissions(data.submissions || []);
      if (Array.isArray(data.vendors)) setRegisterVendors(data.vendors);
    } catch (e) {
      toast({ title: "Fel", description: (e as Error).message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [token]);

  // Använd uppdaterat leverantörsnamn från ISV-katalogen när det finns
  const solutionOptions = useMemo(
    () =>
      BC_ISV_SOLUTIONS.map((s) => ({
        id: s.id,
        name: s.name,
        vendor: contacts?.[s.id]?.vendor?.trim() || s.vendor,
      })).sort((a, b) => a.vendor.localeCompare(b.vendor, "sv") || a.name.localeCompare(b.name, "sv")),
    [contacts]
  );

  const pending = useMemo(() => submissions.filter((s) => s.status === "pending"), [submissions]);

  /** Lägger upp en leverantör utan produkter. Ger leverantörens kortnamn; finns den redan används den befintliga. */
  const createVendor = async (contactEmail: string): Promise<string | null> => {
    const res = await fetch(`${baseUrl}?action=create_vendor`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ name: typedVendor, website: newVendorWebsite.trim(), contact_email: contactEmail, contact_name: vendorName.trim() || undefined }),
    });
    if (res.status === 401) { onSessionExpired(); return null; }
    const data = await res.json();
    if (res.status === 409 && data?.vendor?.slug) return data.vendor.slug as string;
    if (!res.ok) throw new Error(data?.error || "Kunde inte lägga upp leverantören");
    return data.vendor.slug as string;
  };

  const create = async () => {
    const sol = BC_ISV_SOLUTIONS.find((s) => s.id === solutionId);
    if ((scope === "solution" ? !sol : !typedVendor) || !email.trim()) {
      toast({ title: scope === "solution" ? "Fyll i lösning och e-post" : "Fyll i leverantör och e-post", variant: "destructive" });
      return;
    }
    setBusy(true);
    try {
      let slug = matchedVendor?.slug || "";
      if (isNewVendor) {
        const created = await createVendor(email.trim());
        if (!created) return;
        slug = created;
      }
      const res = await fetch(`${baseUrl}?action=create`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify(
          scope === "vendor"
            ? { scope: "vendor", vendor_slug: slug, vendor_name: vendorName || undefined, email: email.trim(), send_email: sendEmail }
            : { solution_id: sol!.id, solution_name: sol!.name, vendor_name: vendorName || sol!.vendor, email: email.trim(), send_email: sendEmail },
        ),
      });
      if (res.status === 401) return onSessionExpired();
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Kunde inte skapa länk");
      await navigator.clipboard.writeText(data.link).catch(() => {});
      toast({
        title: data.emailError ? "Länk skapad (mejl misslyckades)" : "Profileringslänk skapad",
        description: data.emailError || `${data.link} – kopierad till urklipp`,
      });
      setEmail("");
      setVendorName("");
      setVendorInput("");
      setNewVendorWebsite("");
      await load();
    } catch (e) {
      toast({ title: "Fel", description: (e as Error).message, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (inv: Invitation) => {
    if (!confirm(`Ta bort inbjudan för ${inv.solution_name}?`)) return;
    const res = await fetch(`${baseUrl}?action=delete&id=${inv.id}`, { method: "DELETE", headers: authHeaders() });
    if (res.status === 401) return onSessionExpired();
    await load();
  };

  const decide = async (submission: Submission, approve: boolean) => {
    setBusy(true);
    try {
      const res = await fetch(`${baseUrl}?action=${approve ? "approve" : "reject"}`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ submission_id: submission.id }),
      });
      if (res.status === 401) return onSessionExpired();
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Kunde inte spara beslut");
      toast({ title: approve ? "Godkänd" : "Avvisad" });
      setReview(null);
      await load();
      if (approve) onApproved?.();
    } catch (e) {
      toast({ title: "Fel", description: (e as Error).message, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Send className="h-5 w-5 text-[hsl(var(--cta-orange))]" />
            Profileringslänkar till ISV-leverantörer
          </CardTitle>
          <CardDescription>
            Skriv leverantörens namn och kontaktens e-post och klicka på Skapa länk. Leverantören fyller i sin
            profil och sina tilläggsprodukter via länken, som gäller i 90 dagar. Du granskar innan något publiceras.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4 items-end">
            {scope === "vendor" ? (
              <div>
                <Label htmlFor="isv-link-vendor">Leverantör</Label>
                <Input
                  id="isv-link-vendor"
                  list="isv-link-vendors"
                  value={vendorInput}
                  onChange={(e) => onVendorInput(e.target.value)}
                  placeholder="Skriv leverantörens namn"
                  autoComplete="off"
                />
                <datalist id="isv-link-vendors">
                  {vendorOptions.map((v) => <option key={v.slug} value={v.name} />)}
                </datalist>
              </div>
            ) : (
              <div>
                <Label htmlFor="isv-link-solution">Lösning</Label>
                <select
                  id="isv-link-solution"
                  className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                  value={solutionId}
                  onChange={(e) => selectSolution(e.target.value)}
                >
                  <option value="">Välj lösning…</option>
                  {solutionOptions.map((s) => (
                    <option key={s.id} value={s.id}>{s.name} ({s.vendor})</option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <Label htmlFor="isv-link-email">Kontaktens e-post</Label>
              <Input id="isv-link-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="kontakt@leverantor.se" />
            </div>
            <div>
              <Label htmlFor="isv-link-contact">Kontaktens namn (valfritt)</Label>
              <Input id="isv-link-contact" value={vendorName} onChange={(e) => setVendorName(e.target.value)} placeholder="Används i hälsningen" />
            </div>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-sm">
                <Checkbox checked={sendEmail} onCheckedChange={(v) => setSendEmail(!!v)} />
                <Mail className="h-4 w-4" /> Mejla
              </label>
              <Button onClick={create} disabled={busy}>Skapa länk</Button>
            </div>
            {isNewVendor && (
              <div className="md:col-span-2">
                <Label htmlFor="isv-new-vendor-website">Webbplats (valfritt)</Label>
                <Input id="isv-new-vendor-website" value={newVendorWebsite} onChange={(e) => setNewVendorWebsite(e.target.value)} placeholder="https://leverantor.se" />
              </div>
            )}
          </div>
          {scope === "vendor" && typedVendor && (
            <p className="text-sm text-muted-foreground" role="status">
              {matchedVendor
                ? `${matchedVendor.name} finns i registret. Länken gäller leverantörens profil, alla dess produkter och nya produkter.`
                : `${typedVendor} finns inte i registret och läggs upp när du skapar länken. Leverantören lägger själv upp sina tilläggsprodukter, som du granskar innan de publiceras.`}
            </p>
          )}
          <p className="text-sm text-muted-foreground">
            Länken kopieras när den skapas. Med Mejla ikryssad skickas den också till kontakten.{" "}
            <button type="button" className="underline underline-offset-2 text-foreground" onClick={() => setScope(scope === "vendor" ? "solution" : "vendor")}>
              {scope === "vendor" ? "Skapa länk för en enskild produkt i stället" : "Skapa länk för hela leverantören i stället"}
            </button>
          </p>

          {pending.length > 0 && (
            <div className="rounded-md border border-[hsl(var(--cta-orange))]/40 bg-[hsl(var(--cta-orange))]/5 p-4">
              <p className="text-sm font-medium mb-2">{pending.length} inskickad(e) beskrivning(ar) att granska</p>
              <div className="flex flex-wrap gap-2">
                {pending.map((s) => (
                  <Button key={s.id} size="sm" variant="outline" onClick={() => setReview(s)}>
                    Granska {KIND_LABEL[s.kind || "solution_update"]}: {s.kind === "new_solution" ? s.payload?.name : invitations.find((i) => i.id === s.invitation_id)?.solution_name || s.solution_id}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {loading ? (
            <p className="text-sm text-muted-foreground py-6 text-center">Laddar…</p>
          ) : invitations.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">Inga länkar skapade ännu.</p>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Lösning</TableHead>
                    <TableHead>E-post</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Giltig t.o.m.</TableHead>
                    <TableHead className="text-right">Åtgärd</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invitations.map((inv) => (
                    <TableRow key={inv.id}>
                      <TableCell className="font-medium">{inv.solution_name}</TableCell>
                      <TableCell className="text-muted-foreground">{inv.email}</TableCell>
                      <TableCell><Badge variant="outline">{inv.status}</Badge></TableCell>
                      <TableCell className="text-muted-foreground">{fmt(inv.expires_at)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              navigator.clipboard.writeText(`${PUBLIC_BASE}/isv-profil/${inv.token}`);
                              toast({ title: "Länk kopierad" });
                            }}
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => remove(inv)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!review} onOpenChange={(o) => !o && setReview(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Granska inskick: {KIND_LABEL[review?.kind || "solution_update"]}</DialogTitle>
          </DialogHeader>
          {review && (
            <div className="space-y-2 text-sm">
              <div className="flex flex-wrap gap-1.5">
                {review.confirm_information && <Badge variant="outline">Leverantören bekräftar uppgifterna</Badge>}
                {review.kind === "new_solution" && (
                  <Badge variant="outline">{review.request_publication ? "Begär publicering" : "Sparas opublicerad"}</Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                Godkännande ändrar bara {review.kind === "vendor_profile" ? "leverantörsprofilen" : "produkten"}. Verifiering sätts separat under Informationsstatus.
              </p>
            </div>
          )}
          {review && review.kind === "vendor_profile" && (
            <div className="space-y-3 text-sm">
              <div><Label>Om leverantören</Label><p className="mt-1 whitespace-pre-line">{review.payload?.description || "(oförändrat)"}</p></div>
              <div><Label>Webbplats</Label><p className="mt-1">{review.payload?.website || "(oförändrat)"}</p></div>
              <div><Label>Logotyp</Label>{review.payload?.logo_url ? <a href={review.payload.logo_url} target="_blank" rel="noreferrer"><img src={review.payload.logo_url} alt="Logotyp" className="mt-1 h-12 object-contain" /></a> : <p className="mt-1">(oförändrat)</p>}</div>
              <div><Label>Foto på säljare</Label>{review.payload?.contact_photo_url ? <a href={review.payload.contact_photo_url} target="_blank" rel="noreferrer"><img src={review.payload.contact_photo_url} alt="Säljare" className="mt-1 h-16 w-16 object-cover rounded-full" /></a> : <p className="mt-1">(inget)</p>}</div>
              <div className="text-muted-foreground">{review.contact_name} · {review.contact_email}{review.notes && <p className="mt-2 italic">{review.notes}</p>}</div>
            </div>
          )}
          {review && review.kind !== "vendor_profile" && (
            <div className="space-y-4 text-sm">
              {review.kind === "new_solution" && (
                <div><Label>Namn och kategori</Label><p className="mt-1">{review.payload?.name} · {review.payload?.category || "Ingen kategori vald"}</p></div>
              )}
              <div>
                <Label>Produkter</Label>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {review.products.map((p) => <Badge key={p} variant="outline">{p}</Badge>)}
                </div>
              </div>
              <div>
                <Label>Branscher</Label>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {review.industries.length
                    ? review.industries.map((i) => <Badge key={i} variant="outline">{i}</Badge>)
                    : <span className="text-muted-foreground">Generell</span>}
                </div>
              </div>
              {(review.payload?.sales_contact_name || review.payload?.sales_contact_email) && (
                <div><Label>Säljkontakt för produkten</Label>
                  <div className="mt-1 flex items-center gap-3">
                    {review.payload?.sales_contact_photo_url && <img src={review.payload.sales_contact_photo_url} alt="Säljare" className="h-12 w-12 object-cover rounded-full" />}
                    <p>{[review.payload?.sales_contact_name, review.payload?.sales_contact_email, review.payload?.sales_contact_phone].filter(Boolean).join(" · ")}</p>
                  </div>
                </div>
              )}
              <div><Label>Kort beskrivning</Label><p className="mt-1">{review.short_description}</p></div>
              <div><Label>Vad lösningen är</Label><p className="mt-1 whitespace-pre-line">{review.what}</p></div>
              <div><Label>När den passar</Label><p className="mt-1 whitespace-pre-line">{review.when_fits}</p></div>
              <div>
                <Label>Används till</Label>
                <ul className="list-disc pl-5 mt-1">{review.use_cases.map((u) => <li key={u}>{u}</li>)}</ul>
              </div>
              <div>
                <Label>Kombinationer</Label>
                <ul className="list-disc pl-5 mt-1">{review.combos.map((c) => <li key={c}>{c}</li>)}</ul>
              </div>
              <div className="text-muted-foreground">
                {review.contact_name} · {review.contact_email} · {review.vendor_website}
                {review.notes && <p className="mt-2 italic">{review.notes}</p>}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => review && decide(review, false)} disabled={busy}>
              <X className="h-4 w-4 mr-1" /> Avvisa
            </Button>
            <Button onClick={() => review && decide(review, true)} disabled={busy}>
              <Check className="h-4 w-4 mr-1" /> Godkänn
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
