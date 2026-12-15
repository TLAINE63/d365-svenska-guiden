import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useQuery } from "@tanstack/react-query";
import { Copy, Printer, Loader2, Eye, Download } from "lucide-react";
import { z } from "zod";
import { SALES_KIT_INCLUDED, SALES_LETTER_DEFAULT_OFFER, defaultSalesLetterIntro, salesLetterHtml, salesLetterSubject } from "@/lib/salesLetter";
import { downloadReport, emailDraft } from "@/lib/wrappedReports";
import type { RegisterCompany, RegisterContact } from "@/components/RedaktionRegister";
import { toast } from "sonner";
import { FINDERS_FEE_CAP_TEXT } from "@/lib/partnerOrder";
import { useSiteTrafficStats } from "@/hooks/useSiteTrafficStats";
import { PRODUCT_LABEL, useBasicPartners } from "@/hooks/useBasicPartners";
import { documentedProductKeys } from "@/components/partner/PartnerBasicCard";
import { ORGANIZATION } from "@/data/organization";

/**
 * Säljunderlag Premium (inspirerat av "Premium Partner – nytt erbjudande 2026").
 * Visar sajtens verkliga trafik och vald partners egna månadssiffror (samma källa
 * som månadsrapporten) bredvid erbjudandet, så underlaget aldrig innehåller handskrivna siffror.
 */
type Metrics = { profileViews: number; profileVisitors: number; listed: number; matched: number; compared: number; saved: number; websiteClicks: number };
type Row = { slug: string; name: string; is_featured: boolean; current: Metrics | null; previous: Metrics | null };
type Resp = { month: string; previous_month: string; rows: Row[] };

const NB = "\u00A0";
const D365 = `Dynamics${NB}365`;
const fmt = (n: number) => n.toLocaleString("sv-SE");
function lastFullMonth() {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 1)).toISOString().slice(0, 7);
}

const JOURNEY = ["Behov", "Utforska", "Jämföra", "Ta kontakt", "Välja", "Utveckla"];
const INCLUDED = SALES_KIT_INCLUDED;

export default function RedaktionSalesKitTab({ token }: { token: string | null }) {
  const traffic = useSiteTrafficStats(token, true, "admin");
  const [month, setMonth] = useState(lastFullMonth());
  const [data, setData] = useState<Resp | null>(null);
  const [loading, setLoading] = useState(false);
  const [slug, setSlug] = useState<string>("none");

  useEffect(() => {
    if (!token) return;
    let cancel = false;
    setLoading(true);
    supabase.functions.invoke("manage-partner-reports", { body: { action: "partner_monthly_stats", token, month } })
      .then(({ data: res, error }) => {
        if (cancel) return;
        setLoading(false);
        if (error || res?.error) { toast.error("Kunde inte hämta partnersiffror"); return; }
        setData(res);
      });
    return () => { cancel = true; };
  }, [token, month]);

  const rows = useMemo(() => [...(data?.rows || [])].sort((a, b) => a.name.localeCompare(b.name, "sv")), [data]);
  const sel = rows.find((r) => r.slug === slug) || null;
  const t30 = traffic.totals.d30;
  const t90 = traffic.totals.d90;
  const topPages = traffic.topPages.d30.filter((p) => p.views > 0).slice(0, 6);
  const m = sel?.current;

  // Säljbrev: mottagare hämtas från Huvudregistret och brevet lämnar sajten endast som mejlutkast.
  const register = useQuery({ queryKey: ["company-register", token], enabled: !!token, queryFn: async () => {
    const { data: res, error } = await supabase.functions.invoke("manage-register", { body: { action: "list", token } });
    if (error) throw error;
    return res as { companies: RegisterCompany[]; contacts: RegisterContact[] };
  } });
  const contacts = useMemo(() => {
    if (!sel || !register.data) return [];
    const ids = new Set(register.data.companies.filter((c) => c.partner_slug === sel.slug).map((c) => c.id));
    return register.data.contacts.filter((k) => ids.has(k.company_id) && k.email);
  }, [sel, register.data]);
  const [picked, setPicked] = useState<string[]>([]);
  const [extra, setExtra] = useState("");
  const [intro, setIntro] = useState("");
  const [offerText, setOfferText] = useState(SALES_LETTER_DEFAULT_OFFER);
  const [offerDeadline, setOfferDeadline] = useState("");
  const [preview, setPreview] = useState(false);
  useEffect(() => { setPicked([]); setExtra(""); setIntro(sel ? defaultSalesLetterIntro(sel.name, sel.is_featured) : ""); }, [sel?.slug]); // eslint-disable-line react-hooks/exhaustive-deps
  // Grundprofilens faktiska uppgifter, så att brevet bara nämner det som visas i mottagarens profil.
  const basicPartners = useBasicPartners();
  const profile = useMemo(() => {
    if (!sel) return undefined;
    if (sel.is_featured) return { url: `${ORGANIZATION.url}/partner/${sel.slug}/`, products: [], industries: [] };
    const basic = basicPartners.data?.find((b) => b.slug === sel.slug);
    if (!basic) return undefined;
    return { url: `${ORGANIZATION.url}/basic/${basic.slug}/`, products: documentedProductKeys(basic).map((k) => PRODUCT_LABEL[k]), industries: basic.display_industries || [] };
  }, [sel, basicPartners.data]);
  const pickedContacts = contacts.filter((k) => picked.includes(k.id));
  const recipients = [...new Set([...pickedContacts.map((k) => (k.email as string).toLowerCase()), ...(extra.trim() ? [extra.trim().toLowerCase()] : [])])];
  const letterHtml = () => salesLetterHtml({
    partnerName: sel!.name, isPremium: sel!.is_featured, month: data?.month || month,
    site: { uniqueVisitors: t30.uniqueVisitors, pageViews: t30.pageViews }, metrics: m || null,
    greetingName: pickedContacts.length === 1 && !extra.trim() ? (pickedContacts[0].contact_name || "").trim().split(/\s+/)[0] || undefined : undefined,
    intro, offerText, offerDeadline, profile,
  });
  const downloadLetter = () => {
    if (!sel) return;
    if (extra.trim() && !z.string().email().safeParse(extra.trim()).success) { toast.error("Kontrollera e-postadressen under Annan mottagare."); return; }
    if (!recipients.length) { toast.error("Välj minst en mottagare eller ange en e-postadress."); return; }
    if (traffic.loading || loading || basicPartners.isLoading) { toast.error("Vänta tills siffrorna har hämtats."); return; }
    downloadReport(emailDraft(letterHtml(), salesLetterSubject(sel.name, data?.month || month), recipients, false), `saljbrev-${sel.slug}.eml`, "message/rfc822");
    toast.success("Mejlutkastet är hämtat. Öppna filen i ditt mejlprogram och skicka därifrån.");
  };

  const pitchText = () => {
    const lines = [
      `${sel ? sel.name + " – " : ""}Premium Partner på d365.se`,
      "",
      `d365.se senaste 30 dagarna: ${fmt(t30.uniqueVisitors)} unika besökare och ${fmt(t30.pageViews)} sidvisningar (90 dagar: ${fmt(t90.uniqueVisitors)} / ${fmt(t90.pageViews)}).`,
    ];
    if (sel && m) {
      lines.push(`${sel.name} under ${data?.month}: visad i partnerlistan för ${fmt(m.listed)} köpare, matchad ${fmt(m.matched)}, jämförd ${fmt(m.compared)}, ${fmt(m.profileViews)} profilvisningar och ${fmt(m.websiteClicks)} klick till er webbplats.`);
    }
    lines.push(
      "",
      "57 % av köpresan har passerat när första leverantörskontakten sker. 84 % av europeiska B2B-köpgrupper väljer slutligen den leverantör de föredrog redan före första leverantörskontakten (6sense 2026).",
      "",
      `Premium: 1 000 kr/mån eller 8 000 kr/år för ett produktområde, 1 300 kr/mån eller 10 500 kr/år för två och 1 500 kr/mån eller 12 000 kr/år för tre, exkl. moms (årspris sparar 33 %). Premium och affärsförmedling kan tecknas var för sig. Affärsförmedling, samma för alla produktområden, nya projekt, partnerbyte och expertförmedling: kvalificerade kundmöten är kostnadsfria för alla. Vid vunnen affär 2,5 % (Premium) eller 5 % (Grundprofil) av fakturerat konsult- och projektvärde. ${FINDERS_FEE_CAP_TEXT}`,
      "Ingår även: direktlänk till er webbplats med UTM-mätning, månadsrapport med visningar, jämförelser och klick, samt INSIDE-intervju som endast kan bokas av Premiumpartners (4 900 kr, exklusive moms).",
      "Vi lovar inte ett visst antal leads, vi arbetar löpande för att hitta relevanta möjligheter.",
      "",
      "Thomas Laine · thomas.laine@dynamicfactory.se · d365.se",
    );
    return lines.join("\n");
  };

  return (
    <div className="space-y-4">
      <Card className="print:hidden">
        <CardHeader>
          <CardTitle>Säljunderlag Premium</CardTitle>
          <CardDescription>Välj partner för att lägga in deras egna siffror. Skriv ut som PDF, kopiera texten eller skapa ett säljbrev till partnern.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <Select value={slug} onValueChange={setSlug}>
            <SelectTrigger className="w-72"><SelectValue placeholder="Välj partner" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Allmänt underlag (ingen partner)</SelectItem>
              {rows.map((r) => <SelectItem key={r.slug} value={r.slug}>{r.name}{r.is_featured ? "" : " (grundprofil)"}</SelectItem>)}
            </SelectContent>
          </Select>
          <Input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} className="w-44" />
          {(loading || traffic.loading) && <Loader2 className="w-4 h-4 animate-spin" />}
          <Button variant="outline" size="sm" onClick={async () => { await navigator.clipboard.writeText(pitchText()); toast.success("Säljtexten är kopierad"); }}><Copy className="w-4 h-4 mr-1" />Kopiera säljtext</Button>
          <Button size="sm" onClick={() => window.print()}><Printer className="w-4 h-4 mr-1" />Skriv ut / spara som PDF</Button>
        </CardContent>
      </Card>

      {sel && (
        <Card className="print:hidden">
          <CardHeader>
            <CardTitle>Säljbrev till {sel.name}</CardTitle>
            <CardDescription>Brevet bygger på underlaget nedan med partnerns egna siffror. Du hämtar ett mejlutkast som öppnas i ditt mejlprogram. Ingenting skickas från sajten.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <fieldset>
              <legend className="text-sm font-medium">Mottagare från Huvudregistret</legend>
              {register.isLoading ? <p className="mt-2 text-sm text-muted-foreground">Hämtar kontaktpersoner…</p>
                : register.isError ? <p className="mt-2 text-sm text-muted-foreground">Kontaktpersonerna kunde inte hämtas. Ange en adress nedan.</p>
                : contacts.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Inga kontaktpersoner med e-post finns för {sel.name}. Lägg till en under Partners & ISV, Huvudregister, eller ange en adress nedan.</p>
                : (
                  <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                    {contacts.map((k) => (
                      <li key={k.id} className="flex items-start gap-2">
                        <Checkbox id={`letter-${k.id}`} className="mt-1" checked={picked.includes(k.id)} onCheckedChange={(on) => setPicked((prev) => on ? [...prev, k.id] : prev.filter((id) => id !== k.id))} />
                        <Label htmlFor={`letter-${k.id}`} className="font-normal leading-snug">{k.contact_name || k.email}{k.title ? `, ${k.title}` : ""}<span className="block text-xs text-muted-foreground break-all">{k.email}</span></Label>
                      </li>
                    ))}
                  </ul>
                )}
            </fieldset>
            <div className="max-w-md space-y-1">
              <Label htmlFor="letter-extra">Annan mottagare (valfritt)</Label>
              <Input id="letter-extra" type="email" value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="namn@partner.se" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="letter-intro">Personlig inledning</Label>
              <Textarea id="letter-intro" rows={4} value={intro} onChange={(e) => setIntro(e.target.value)} />
              <p className="text-xs text-muted-foreground">Brevet inleds med förnamnet när du valt en mottagare, annars med ”Hej,”. Siffror, innehåll, priser och signatur läggs till automatiskt.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-[1fr_12rem]">
              <div className="space-y-1">
                <Label htmlFor="letter-offer">Extra som ingår (valfritt)</Label>
                <Input id="letter-offer" value={offerText} onChange={(e) => setOfferText(e.target.value)} maxLength={160} placeholder="Till exempel: INSIDE-intervju ingår utan kostnad" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="letter-deadline">Beställning senast</Label>
                <Input id="letter-deadline" type="date" value={offerDeadline} onChange={(e) => setOfferDeadline(e.target.value)} />
              </div>
              <p className="text-xs text-muted-foreground sm:col-span-2">Visas som en markerad ruta i brevet. Förifyllt med introduktionsbonusen i Partnererbjudande 2027. Töm fältet för ett brev utan extra erbjudande. Det du skriver här är ett löfte till partnern och ändrar inga priser på sajten.</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="outline" size="sm" onClick={() => setPreview(true)}><Eye className="w-4 h-4 mr-1" />Förhandsgranska säljbrev</Button>
              <Button size="sm" onClick={downloadLetter}><Download className="w-4 h-4 mr-1" />Hämta mejlutkast</Button>
              <p className="text-sm text-muted-foreground" role="status">{recipients.length} {recipients.length === 1 ? "mottagare vald" : "mottagare valda"}</p>
            </div>
          </CardContent>
        </Card>
      )}
      <Dialog open={preview && !!sel} onOpenChange={setPreview}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Säljbrev till {sel?.name}</DialogTitle>
            <DialogDescription>Ämne: {sel ? salesLetterSubject(sel.name, data?.month || month) : ""}</DialogDescription>
          </DialogHeader>
          {preview && sel && <iframe title="Förhandsvisning av säljbrev" srcDoc={letterHtml()} sandbox="" className="h-[70vh] w-full rounded border bg-white" />}
        </DialogContent>
      </Dialog>

      <article data-sales-kit className="rounded-xl border bg-card overflow-hidden print:border-0">
        <header className="bg-primary text-primary-foreground p-8">
          <p className="text-xs uppercase tracking-widest opacity-80">Nytt Premium-erbjudande · d365.se</p>
          <h2 className="mt-2 text-3xl font-bold leading-tight">Era nästa {D365}-kunder letar redan. Finns ni med när de väljer partner?</h2>
          <p className="mt-3 max-w-2xl opacity-90">Bli synligare under hela köpresan och låt oss arbeta aktivt för att skapa relevanta affärsmöjligheter{sel ? ` för ${sel.name}` : ""}.</p>
        </header>

        <section className="p-8 grid gap-4 md:grid-cols-4">
          <Stat label="Unika besökare, 30 dagar" value={fmt(t30.uniqueVisitors)} />
          <Stat label="Sidvisningar, 30 dagar" value={fmt(t30.pageViews)} />
          <Stat label="57 %" value="av köpresan" note="har passerat före första leverantörskontakt" />
          <Stat label="84 %" value="förstahandsval" note="vinner slutligen affären, enligt europeiska B2B-köpgrupper" />
          <p className="md:col-span-4 text-xs text-muted-foreground">Trafik: d365.se, anonym och cookiefri mätning. Köpresa: 6sense, 2026 B2B Buyer Experience Report – European Edition.</p>
        </section>

        {sel && (
          <section className="px-8 pb-8">
            <h3 className="text-lg font-semibold">{sel.name} på d365.se, {data?.month}</h3>
            {m ? (
              <div className="mt-3 grid gap-3 grid-cols-2 md:grid-cols-5">
                <Stat label="Visad i listan" value={fmt(m.listed)} note="unika köpare" />
                <Stat label="Matchad" value={fmt(m.matched)} note="unika" />
                <Stat label="Jämförd" value={fmt(m.compared)} note="mot andra partners" />
                <Stat label="Profilvisningar" value={fmt(m.profileViews)} />
                <Stat label="Klick till webbplats" value={fmt(m.websiteClicks)} />
              </div>
            ) : <p className="mt-2 text-sm text-muted-foreground">Inga registrerade siffror för perioden.</p>}
            {!sel.is_featured && <p className="mt-3 text-sm">Som grundprofil syns ni, men köparen kan inte klicka vidare till er webbplats. Premium ger direktknapp, verifiering och aktiv förmedling.</p>}
          </section>
        )}

        <section className="px-8 pb-8">
          <h3 className="text-lg font-semibold">Vi hjälper kunden att köpa, och er att bli valda</h3>
          <ol className="mt-3 flex flex-wrap gap-2">
            {JOURNEY.map((s, i) => <li key={s} className="rounded-full border px-3 py-1 text-sm"><span className="font-semibold text-accent">{i + 1}</span> {s}</li>)}
          </ol>
          {topPages.length > 0 && (
            <div className="mt-4">
              <p className="text-sm font-medium">Mest besökta sidor senaste 30 dagarna</p>
              <ul className="mt-2 grid gap-1 md:grid-cols-2 text-sm text-muted-foreground">
                {topPages.map((p) => <li key={p.path} className="flex justify-between gap-3 border-b py-1"><span className="truncate">{p.path}</span><span>{fmt(p.views)}</span></li>)}
              </ul>
            </div>
          )}
        </section>

        <section className="px-8 pb-8">
          <h3 className="text-lg font-semibold">Mer än en plats i partnerkatalogen</h3>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            {INCLUDED.map(([t, d], i) => (
              <div key={t} className="rounded-lg border p-4">
                <p className="text-xs font-semibold text-accent">{String(i + 1).padStart(2, "0")}</p>
                <p className="font-semibold">{t}</p>
                <p className="text-sm text-muted-foreground">{d}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="px-8 pb-8 grid gap-4 md:grid-cols-2">
          <div className="rounded-lg border-2 border-primary p-6">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">Premium Partner</p>
            <p className="mt-1 text-3xl font-bold whitespace-nowrap">8{NB}000 kr/år</p>
            <p className="text-sm text-muted-foreground">exkl. moms, årsbetalning. Spara 4{NB}000 kr (33 %) mot 1 000 kr/mån.</p>
          </div>
          <div className="rounded-lg border p-6">
            <p className="font-semibold">Möte → Affär → Affärsförmedling</p>
            <p className="mt-1 text-sm text-muted-foreground">Tecknas separat från Premium. Samma villkor för alla produktområden (exkl. moms):</p>
            <table className="mt-2 w-full text-xs">
              <thead><tr className="text-muted-foreground"><th className="text-left font-normal py-1">Villkor</th><th className="text-right font-normal">Premium / Grundprofil</th></tr></thead>
              <tbody>
                <tr className="border-t"><td className="py-1">Vid vunnen affär</td><td className="text-right whitespace-nowrap">2,5 % / 5 %</td></tr>
                
              </tbody>
            </table>
            <p className="mt-2 text-xs text-muted-foreground">Gäller nya projekt, partnerbyte och expertförmedling (per expert, efter intervju). Kundavtalet ska tecknas inom 6 månader från mötet; avgiften beräknas på fakturerat konsult- och projektvärde under de första 12 månaderna från kundavtalet. {FINDERS_FEE_CAP_TEXT}</p>
          </div>
          <p className="md:col-span-2 text-xs text-muted-foreground">Verifierad är en kontroll, Premium är ett erbjudande. Matchning styrs av kundens behov, inte betalnivå. Vi lovar inte ett visst antal leads.</p>
        </section>

        <footer className="border-t px-8 py-5 text-sm flex flex-wrap justify-between gap-2">
          <span className="font-semibold">Ska vi skapa fler affärsmöjligheter tillsammans?</span>
          <span className="text-muted-foreground">thomas.laine@dynamicfactory.se · d365.se</span>
        </footer>
      </article>
    </div>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-lg border bg-background p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-2xl font-bold">{value}</p>
      {note && <p className="text-xs text-muted-foreground">{note}</p>}
    </div>
  );
}
