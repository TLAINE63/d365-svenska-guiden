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
/** Val i leverantörslistan som öppnar fälten för en ny leverantör. */
const NEW_VENDOR = "__ny__";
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
  const [scope, setScope] = useState<"solution" | "vendor">("solution");
  const [vendorSlug, setVendorSlug] = useState("");
  const vendors = useIsvVendors();
  // Registrets alla leverantörer (även nyupplagda utan produkter); den öppna listan är reserv tills registret laddats.
  const [registerVendors, setRegisterVendors] = useState<{ slug: string; name: string }[] | null>(null);
  const vendorOptions = useMemo(
    () => (registerVendors || Object.values(vendors).map((v) => ({ slug: v.slug, name: v.name }))).slice().sort((a, b) => a.name.localeCompare(b.name, "sv")),
    [vendors, registerVendors],
  );
  const [newVendorName, setNewVendorName] = useState("");
  const [newVendorWebsite, setNewVendorWebsite] = useState("");
  const isNewVendor = scope === "vendor" && vendorSlug === NEW_VENDOR;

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

  /** Lägger upp en leverantör utan produkter. Ger leverantörens kortnamn, eller null om det inte gick. */
  const createVendor = async (contactEmail?: string): Promise<string | null> => {
    if (!newVendorName.trim()) {
      toast({ title: "Fyll i leverantörens namn", variant: "destructive" });
      return null;
    }
    const res = await fetch(`${baseUrl}?action=create_vendor`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ name: newVendorName.trim(), website: newVendorWebsite.trim(), contact_email: contactEmail || undefined }),
    });
    if (res.status === 401) { onSessionExpired(); return null; }
    const data = await res.json();
    if (res.status === 409 && data?.vendor?.slug) {
      // Finns redan: välj den i listan i stället för att skapa en dubblett.
      setVendorSlug(data.vendor.slug);
      toast({ title: "Leverantören finns redan", description: `${data.vendor.name} är vald i listan. Klicka på Skapa länk för att skicka länken.` });
      return null;
    }
    if (!res.ok) throw new Error(data?.error || "Kunde inte lägga upp leverantören");
    setRegisterVendors((prev) => [...(prev || vendorOptions), data.vendor]);
    setVendorSlug(data.vendor.slug);
    setNewVendorName("");
    setNewVendorWebsite("");
    return data.vendor.slug as string;
  };

  const addVendorOnly = async () => {
    setBusy(true);
    try {
      const slug = await createVendor(email.trim() || undefined);
      if (slug) toast({ title: "Leverantören är upplagd", description: "Den är vald i listan. Skapa länken när du vill skicka den." });
    } catch (e) {
      toast({ title: "Fel", description: (e as Error).message, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const create = async () => {
    const sol = BC_ISV_SOLUTIONS.find((s) => s.id === solutionId);
    if ((scope === "solution" ? !sol : !vendorSlug) || !email.trim()) {
      toast({ title: scope === "solution" ? "Fyll i lösning och e-post" : "Välj leverantör och fyll i e-post", variant: "destructive" });
      return;
    }
    setBusy(true);
    try {
      let slug = vendorSlug;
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
            Skicka en personlig länk där leverantören själv beskriver lösningen, väljer vilka
            Dynamics 365-produkter den är byggd för och vilka branscher den passar för. Länken är
            giltig i 90 dagar och du granskar innan publicering.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-4 text-sm" role="radiogroup" aria-label="Länken gäller">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="radio" name="isv-scope" checked={scope === "solution"} onChange={() => setScope("solution")} /> En produkt
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="radio" name="isv-scope" checked={scope === "vendor"} onChange={() => setScope("vendor")} /> Hela leverantören (profil, bekräftelse, alla produkter och nya produkter)
            </label>
          </div>
          <div className="grid md:grid-cols-4 gap-3 items-end">
            {scope === "solution" ? (
              <div>
                <Label>Lösning</Label>
                <select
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
            ) : (
              <div>
                <Label>Leverantör</Label>
                <select
                  className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                  value={vendorSlug}
                  onChange={(e) => setVendorSlug(e.target.value)}
                >
                  <option value="">Välj leverantör…</option>
                  <option value={NEW_VENDOR}>+ Ny leverantör…</option>
                  {vendorOptions.map((v) => (
                    <option key={v.slug} value={v.slug}>{v.name}</option>
                  ))}
                </select>
              </div>
            )}
            {isNewVendor && (
              <>
                <div>
                  <Label htmlFor="isv-new-vendor-name">Leverantörens namn</Label>
                  <Input id="isv-new-vendor-name" value={newVendorName} onChange={(e) => setNewVendorName(e.target.value)} placeholder="Företagets namn" />
                </div>
                <div>
                  <Label htmlFor="isv-new-vendor-website">Webbplats (valfritt)</Label>
                  <Input id="isv-new-vendor-website" value={newVendorWebsite} onChange={(e) => setNewVendorWebsite(e.target.value)} placeholder="https://leverantor.se" />
                </div>
              </>
            )}
            <div>
              <Label>Leverantör (valfritt)</Label>
              <Input value={vendorName} onChange={(e) => setVendorName(e.target.value)} placeholder="Kontaktnamn/företag" />
            </div>
            <div>
              <Label>E-post</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="kontakt@leverantor.se" />
            </div>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-sm">
                <Checkbox checked={sendEmail} onCheckedChange={(v) => setSendEmail(!!v)} />
                <Mail className="h-4 w-4" /> Mejla
              </label>
              <Button onClick={create} disabled={busy}>Skapa länk</Button>
            </div>
          </div>
          {isNewVendor && (
            <p className="text-sm text-muted-foreground">
              Leverantören läggs upp utan produkter. Via länken fyller den i sin profil och lägger själv upp sina tilläggsprodukter, som du granskar innan de publiceras.{" "}
              <button type="button" className="underline underline-offset-2 text-foreground" onClick={addVendorOnly} disabled={busy}>
                Lägg bara upp leverantören utan länk
              </button>
            </p>
          )}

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
