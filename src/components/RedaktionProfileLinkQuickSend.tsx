import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Building2, CheckCircle2, Copy, Loader2, Package, Puzzle, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { partnerLevel } from "@/lib/publicationLevel";

export type ProfileLinkKind = "partner" | "isv" | "partner_apps";

interface PartnerOption {
  id: string;
  slug: string;
  name: string;
  is_featured?: boolean | null;
  hide_basic_card?: boolean | null;
  email?: string | null;
  admin_contact_email?: string | null;
  admin_contact_name?: string | null;
  contactPerson?: string | null;
}

interface VendorOption {
  slug: string;
  name: string;
  contact_name?: string | null;
  contact_email?: string | null;
}

interface Props {
  token: string | null;
  partners: PartnerOption[];
  isAdmin: boolean;
  onSessionExpired: () => void;
}

interface LinkResult {
  link: string;
  recipient: string;
  emailAttempted: boolean;
  emailError?: string | null;
}

const KINDS: { id: ProfileLinkKind; label: string; description: string; icon: typeof Building2 }[] = [
  { id: "partner", label: "Partner", description: "Partnerprofil på d365.se", icon: Building2 },
  { id: "isv", label: "ISV", description: "Leverantör och tilläggsprodukter", icon: Package },
  { id: "partner_apps", label: "Partner med appar", description: "Premiumpartnerns egna tillägg", icon: Puzzle },
];

const sameName = (a: string, b: string) => a.trim().localeCompare(b.trim(), "sv", { sensitivity: "accent" }) === 0;

export default function RedaktionProfileLinkQuickSend({ token, partners, isAdmin, onSessionExpired }: Props) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<ProfileLinkKind>("partner");
  const [organization, setOrganization] = useState("");
  const [appPartnerId, setAppPartnerId] = useState("");
  const [email, setEmail] = useState("");
  const [contactName, setContactName] = useState("");
  const [busy, setBusy] = useState<"send" | "copy" | null>(null);
  const [result, setResult] = useState<LinkResult | null>(null);

  const sortedPartners = useMemo(
    () => partners.slice().sort((a, b) => a.name.localeCompare(b.name, "sv")),
    [partners],
  );
  const premiumPartners = useMemo(
    () => sortedPartners.filter((partner) => partnerLevel(partner) === "premium"),
    [sortedPartners],
  );
  const appPartner = premiumPartners.find((partner) => partner.id === appPartnerId) || null;
  const matchedPartner = kind === "partner"
    ? sortedPartners.find((partner) => sameName(partner.name, organization)) || null
    : null;

  const { data: vendors = [], refetch: refetchVendors } = useQuery({
    queryKey: ["redaktion-profile-link-vendors", token],
    enabled: open && !!token,
    queryFn: async (): Promise<VendorOption[]> => {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/manage-isv-invitations?action=list`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          },
        },
      );
      if (response.status === 401) {
        onSessionExpired();
        throw new Error("Sessionen har gått ut");
      }
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || "Kunde inte läsa ISV-registret");
      return (data.vendors || []).sort((a: VendorOption, b: VendorOption) => a.name.localeCompare(b.name, "sv"));
    },
  });
  const matchedVendor = kind !== "partner"
    ? vendors.find((vendor) => sameName(vendor.name, organization)) || null
    : null;

  function resetFields(nextKind = kind) {
    setKind(nextKind);
    setOrganization("");
    setAppPartnerId("");
    setEmail("");
    setContactName("");
    setResult(null);
  }

  function onOrganizationChange(value: string) {
    setOrganization(value);
    setResult(null);
    if (kind === "partner") {
      const hit = sortedPartners.find((partner) => sameName(partner.name, value));
      if (hit) setEmail(hit.admin_contact_email || hit.email || "");
    } else if (kind === "isv") {
      const hit = vendors.find((vendor) => sameName(vendor.name, value));
      if (hit?.contact_email) setEmail(hit.contact_email);
      if (hit?.contact_name) setContactName(hit.contact_name);
    }
  }

  function selectAppPartner(id: string) {
    const partner = premiumPartners.find((item) => item.id === id) || null;
    setAppPartnerId(id);
    setOrganization(partner?.name || "");
    setEmail(partner?.admin_contact_email || partner?.email || "");
    setContactName(partner?.admin_contact_name || partner?.contactPerson || "");
    setResult(null);
  }

  async function copyLink(link: string) {
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      toast.message("Länken är klar", { description: "Markera och kopiera den i fältet." });
    }
  }

  async function submit(sendEmail: boolean) {
    if (!token || busy) return;
    if (!organization.trim() || !email.trim() || (kind === "partner_apps" && !appPartner)) {
      toast.error(kind === "partner_apps" && !appPartner ? "Välj Premiumpartner" : "Fyll i namn och kontaktens e-post");
      return;
    }
    if (kind === "partner" && !matchedPartner && sendEmail && !isAdmin) {
      toast.error("Bara admin kan mejla en helt ny partner. Använd Bara kopiera länk i stället.");
      return;
    }

    setBusy(sendEmail ? "send" : "copy");
    try {
      let link = "";
      let emailError: string | null = null;

      if (kind === "partner") {
        const response = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/partner-invitations?action=create`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              email: email.trim(),
              partner_name: organization.trim(),
              partner_id: matchedPartner?.id || null,
              send_email: sendEmail,
            }),
          },
        );
        if (response.status === 401) return onSessionExpired();
        const data = await response.json();
        if (!response.ok) throw new Error(data?.error || "Kunde inte skapa partnerlänken");
        link = data.link || `https://www.d365.se/partner-update/${data.invitation.token}`;
        emailError = data.emailError || null;
      } else {
        let vendorSlug = matchedVendor?.slug || "";
        // Partner med appar får alltid en säker koppling till den valda Premiumpartnern.
        if (!vendorSlug || kind === "partner_apps") {
          const response = await fetch(
            `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/manage-isv-invitations?action=create_vendor`,
            {
              method: "POST",
              headers: {
                Authorization: `Bearer ${token}`,
                apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                name: organization.trim(),
                contact_email: email.trim(),
                contact_name: contactName.trim() || undefined,
                partner_slug: kind === "partner_apps" ? appPartner!.slug : undefined,
              }),
            },
          );
          if (response.status === 401) return onSessionExpired();
          const data = await response.json();
          if (!response.ok && !(response.status === 409 && data?.vendor?.slug)) {
            throw new Error(data?.error || "Kunde inte lägga upp leverantören");
          }
          vendorSlug = data.vendor.slug;
        }

        const response = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/manage-isv-invitations?action=create`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              scope: "vendor",
              vendor_slug: vendorSlug,
              vendor_name: contactName.trim() || organization.trim(),
              email: email.trim(),
              send_email: sendEmail,
            }),
          },
        );
        if (response.status === 401) return onSessionExpired();
        const data = await response.json();
        if (!response.ok) throw new Error(data?.error || "Kunde inte skapa ISV-länken");
        link = data.link;
        emailError = data.emailError || null;
      }

      await copyLink(link);
      setResult({ link, recipient: organization.trim(), emailAttempted: sendEmail, emailError });
      if (emailError) {
        toast.warning("Länken är skapad, men mejlet kunde inte skickas");
      } else {
        toast.success(sendEmail ? "Profileringslänken är skickad" : "Profileringslänken är kopierad");
      }
      if (kind !== "partner") await refetchVendors();
    } catch (error) {
      toast.error((error as Error).message || "Kunde inte skapa profileringslänken");
    } finally {
      setBusy(null);
    }
  }

  const organizationLabel = kind === "partner"
    ? "Partnernamn"
    : kind === "isv"
      ? "Leverantörens namn"
      : "Appvarumärke eller leverantörsnamn";

  return (
    <>
      <Button onClick={() => setOpen(true)} className="gap-2">
        <Send className="h-4 w-4" /> Skicka profileringslänk
      </Button>
      <Dialog open={open} onOpenChange={(value) => { setOpen(value); if (!value) setBusy(null); }}>
        <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Skicka profileringslänk</DialogTitle>
            <DialogDescription>
              Välj vad mottagaren ska fylla i. En ny partner eller ISV behöver inte läggas upp i förväg.
            </DialogDescription>
          </DialogHeader>

          {result ? (
            <div className="space-y-4 rounded-lg border border-primary/30 bg-primary/5 p-5" role="status">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
                <div>
                  <h3 className="font-semibold">
                    {result.emailError
                      ? "Länken är klar, men mejlet skickades inte"
                      : result.emailAttempted
                        ? "Profileringslänken är skickad"
                        : "Profileringslänken är klar"}
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {result.recipient}. Länken finns här om du vill kopiera den igen.
                  </p>
                </div>
              </div>
              <div>
                <Label htmlFor="quick-profile-result">Profileringslänk</Label>
                <div className="mt-1 flex gap-2">
                  <Input id="quick-profile-result" readOnly value={result.link} onFocus={(event) => event.target.select()} />
                  <Button type="button" variant="outline" size="icon" aria-label="Kopiera länken igen" onClick={() => copyLink(result.link)}>
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              {result.emailError && <p className="text-sm text-destructive">{result.emailError}</p>}
              <Button type="button" variant="outline" onClick={() => resetFields()}>Skapa en till</Button>
            </div>
          ) : (
            <form onSubmit={(event) => { event.preventDefault(); void submit(true); }} className="space-y-5">
              <div className="grid gap-2 sm:grid-cols-3" role="group" aria-label="Typ av profilering">
                {KINDS.map(({ id, label, description, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={kind === id}
                    onClick={() => resetFields(id)}
                    className={`rounded-lg border p-3 text-left transition-colors ${kind === id ? "border-primary bg-primary/10" : "border-border bg-card hover:bg-muted"}`}
                  >
                    <Icon className="mb-2 h-4 w-4 text-primary" aria-hidden="true" />
                    <span className="block text-sm font-semibold">{label}</span>
                    <span className="mt-1 block text-xs leading-snug text-muted-foreground">{description}</span>
                  </button>
                ))}
              </div>

              {kind === "partner_apps" && (
                <div>
                  <Label htmlFor="quick-app-partner">Premiumpartner</Label>
                  <select
                    id="quick-app-partner"
                    className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-base sm:text-sm"
                    value={appPartnerId}
                    onChange={(event) => selectAppPartner(event.target.value)}
                  >
                    <option value="">Välj partner…</option>
                    {premiumPartners.map((partner) => <option key={partner.id} value={partner.id}>{partner.name}</option>)}
                  </select>
                </div>
              )}

              <div>
                <Label htmlFor="quick-profile-organization">{organizationLabel}</Label>
                <Input
                  id="quick-profile-organization"
                  className="mt-1 text-base sm:text-sm"
                  list={kind === "partner" ? "quick-profile-partners" : "quick-profile-vendors"}
                  value={organization}
                  onChange={(event) => onOrganizationChange(event.target.value)}
                  placeholder={kind === "partner_apps" ? "Partnerns namn är förifyllt" : "Skriv eller välj ett namn"}
                  autoComplete="off"
                />
                {kind === "partner" && (
                  <datalist id="quick-profile-partners">
                    {sortedPartners.map((partner) => <option key={partner.id} value={partner.name} />)}
                  </datalist>
                )}
                {kind !== "partner" && (
                  <datalist id="quick-profile-vendors">
                    {vendors.map((vendor) => <option key={vendor.slug} value={vendor.name} />)}
                  </datalist>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="quick-profile-email">Kontaktens e-post</Label>
                  <Input
                    id="quick-profile-email"
                    className="mt-1 text-base sm:text-sm"
                    type="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="kontakt@foretag.se"
                  />
                </div>
                {kind !== "partner" && (
                  <div>
                    <Label htmlFor="quick-profile-contact">Kontaktens namn (valfritt)</Label>
                    <Input
                      id="quick-profile-contact"
                      className="mt-1 text-base sm:text-sm"
                      value={contactName}
                      onChange={(event) => setContactName(event.target.value)}
                      placeholder="Används i hälsningen"
                    />
                  </div>
                )}
              </div>

              {organization.trim() && (
                <p className="text-sm text-muted-foreground" role="status">
                  {kind === "partner"
                    ? matchedPartner
                      ? `${matchedPartner.name} finns i registret och får sin befintliga profil förifylld.`
                      : `${organization.trim()} är en ny partner. Profilen läggs upp när formuläret skickas in.`
                    : kind === "partner_apps"
                      ? `${organization.trim()} kopplas till ${appPartner?.name || "den valda partnern"}. ISV Presence och publicering ändras inte av länken.`
                      : matchedVendor
                        ? `${matchedVendor.name} finns i registret. Länken gäller profilen, befintliga produkter och nya produkter.`
                        : `${organization.trim()} är en ny ISV och läggs upp när länken skapas.`}
                </p>
              )}

              <DialogFooter className="gap-2 sm:space-x-0">
                <Button type="button" variant="outline" disabled={!!busy} onClick={() => void submit(false)}>
                  {busy === "copy" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Copy className="mr-2 h-4 w-4" />}
                  Bara kopiera länk
                </Button>
                <Button type="submit" disabled={!!busy}>
                  {busy === "send" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                  Skicka länk
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
