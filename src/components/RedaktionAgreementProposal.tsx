import { useMemo, useState } from "react";
import { Download, Loader2, Mail } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ORDER_AREAS } from "@/lib/partnerOrder";
import { generateAgreementProposalPdf, proposalDownloadError, proposalEmail, proposalError, proposalFileName, proposalDefaultPeriodEnd, proposalPeriodLine, proposalPremiumPrice, proposalReplyWord, type AgreementProposal, type ProposalArea, type ProposalPeriod } from "@/utils/agreementProposal";

const day = (offset = 0) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
const PERIODS: { id: ProposalPeriod; label: string }[] = [
  { id: "year", label: "Årsbetalning" },
  { id: "month", label: "Månadsbetalning" },
  { id: "choice", label: "Partnern väljer i sitt svar" },
];

/** Bygger ett avtalsförslag som partnern godkänner genom att svara OK på mejlet. Sparar inget och skickar inget själv. */
export default function RedaktionAgreementProposal() {
  const [p, setP] = useState<AgreementProposal>({ partnerName: "", contactName: "", level: "premium", areas: ["bc"], period: "year", mediation: true, startDate: day(), validUntil: day(30), periodEnd: proposalDefaultPeriodEnd(day()) });
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const set = (patch: Partial<AgreementProposal>) => setP((prev) => ({ ...prev, ...patch }));
  const error = useMemo(() => proposalError(p), [p]);
  const premium = p.level === "premium";
  const yearTerm = premium && p.period !== "month";
  // Avtalsperiodens slut följer startdatumet tills Thomas har satt ett eget datum.
  const setStart = (startDate: string) => set({ startDate, ...(p.periodEnd === proposalDefaultPeriodEnd(p.startDate) ? { periodEnd: proposalDefaultPeriodEnd(startDate) } : {}) });
  const toggleArea = (a: ProposalArea, on: boolean) => set({ areas: on ? [...p.areas.filter((x) => x !== a), a] : p.areas.filter((x) => x !== a) });

  async function download() {
    if (error) { toast.error(error); return; }
    setPending(true);
    try {
      const blob = await generateAgreementProposalPdf(p);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url; link.download = proposalFileName(p);
      document.body.appendChild(link);
      try { link.click(); }
      finally {
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
      }
    } catch (cause) { toast.error(proposalDownloadError(cause)); }
    finally { setPending(false); }
  }
  function openEmail() {
    if (error) { toast.error(error); return; }
    const { subject, body } = proposalEmail(p);
    window.location.href = `mailto:${encodeURIComponent(email.trim())}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  return <div className="space-y-6">
    <div>
      <h2 className="text-xl font-semibold">Avtalsförslag</h2>
      <p className="mt-2 max-w-3xl text-sm text-muted-foreground">Svara på frågorna, ladda ner PDF:en och bifoga den i ett mejl till partnern. Partnern godkänner genom att svara OK på mejlet, utan underskrift.</p>
    </div>
    <div className="grid gap-6 rounded-lg border border-border bg-card p-5 lg:grid-cols-2">
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5"><Label htmlFor="proposal-partner">Partner</Label><Input id="proposal-partner" value={p.partnerName} onChange={(e) => set({ partnerName: e.target.value })} placeholder="Företagets namn" maxLength={120} /></div>
          <div className="space-y-1.5"><Label htmlFor="proposal-contact">Kontaktperson (valfritt)</Label><Input id="proposal-contact" value={p.contactName} onChange={(e) => set({ contactName: e.target.value })} maxLength={120} /></div>
        </div>
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">1. Premiumavtal eller Grundprofil</legend>
          <RadioGroup value={p.level} onValueChange={(v) => set({ level: v as AgreementProposal["level"] })} className="flex flex-wrap gap-5">
            <div className="flex items-center gap-2"><RadioGroupItem value="premium" id="proposal-premium" /><Label htmlFor="proposal-premium">Premiumavtal</Label></div>
            <div className="flex items-center gap-2"><RadioGroupItem value="basic" id="proposal-basic" /><Label htmlFor="proposal-basic">Grundprofil</Label></div>
          </RadioGroup>
        </fieldset>
        {premium && <>
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">1a. Produktområden (ett till tre)</legend>
            {(Object.keys(ORDER_AREAS) as ProposalArea[]).map((a) => <div key={a} className="flex items-start gap-2">
              <Checkbox id={`proposal-area-${a}`} checked={p.areas.includes(a)} onCheckedChange={(on) => toggleArea(a, on === true)} className="mt-0.5" />
              <Label htmlFor={`proposal-area-${a}`} className="font-normal leading-snug">{ORDER_AREAS[a]}</Label>
            </div>)}
          </fieldset>
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">Betalning</legend>
            <RadioGroup value={p.period} onValueChange={(v) => set({ period: v as ProposalPeriod })} className="space-y-1">
              {PERIODS.map((x) => <div key={x.id} className="flex items-center gap-2"><RadioGroupItem value={x.id} id={`proposal-period-${x.id}`} /><Label htmlFor={`proposal-period-${x.id}`} className="font-normal">{x.label}</Label></div>)}
            </RadioGroup>
          </fieldset>
        </>}
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">2. Affärsförmedlingsavtal</legend>
          <div className="flex items-start gap-2">
            <Checkbox id="proposal-mediation" checked={p.mediation} onCheckedChange={(on) => set({ mediation: on === true })} className="mt-0.5" />
            <Label htmlFor="proposal-mediation" className="font-normal leading-snug">Ta med Affärsförmedlingsavtalet ({premium ? "2,5\u00a0% med Premium" : "5\u00a0% med Grundprofil"}, högst 100&nbsp;000&nbsp;kr per affär)</Label>
          </div>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5"><Label htmlFor="proposal-start">Startdatum</Label><Input id="proposal-start" type="date" value={p.startDate} onChange={(e) => setStart(e.target.value)} /></div>
          <div className="space-y-1.5"><Label htmlFor="proposal-valid">Svar senast</Label><Input id="proposal-valid" type="date" value={p.validUntil} onChange={(e) => set({ validUntil: e.target.value })} /></div>
        </div>
        {yearTerm && <div className="space-y-1.5">
          <Label htmlFor="proposal-period-end">Årsavgiften gäller till och med</Label>
          <Input id="proposal-period-end" type="date" value={p.periodEnd || ""} onChange={(e) => set({ periodEnd: e.target.value })} className="sm:max-w-[calc(50%-0.5rem)]" />
          <p className="text-xs text-muted-foreground">Förvalt tolv månader från start. Ändra om avgiften ska täcka längre, till exempel hela nästa kalenderår. Uppsägning senast en månad före.</p>
        </div>}
        {premium && p.period !== "year" && <p className="text-xs text-muted-foreground">Månadsbetalning: en månads uppsägningstid, räknat till utgången av månaden efter uppsägningen.</p>}
      </div>
      <div className="flex flex-col gap-4 rounded-md bg-muted p-4 text-sm">
        <h3 className="font-semibold">Förslaget innehåller</h3>
        <ul className="list-disc space-y-1.5 pl-5">
          {premium
            ? <><li>Premium för {p.areas.length || 0} produktområde{p.areas.length === 1 ? "" : "n"}{p.areas.length > 0 && p.areas.length <= 3 ? `: ${proposalPremiumPrice(p)}` : ""}</li><li>Alla villkor för Premium, anpassade efter valda områden</li></>
            : <li>Grundprofil, 0 kr</li>}
          {p.mediation && <li>Alla villkor för Affärsförmedling med {premium ? "Premiums 2,5\u00a0%" : "Grundprofilens 5\u00a0%"} vid vunnen affär, högst 100&nbsp;000&nbsp;kr per affär</li>}
          <li>Start {p.startDate}, svar senast {p.validUntil}</li>
          {premium && !error && <li>Avtalsperiod: {proposalPeriodLine(p)}</li>}
          <li>Godkänns med {proposalReplyWord(p)} i svar på mejlet</li>
        </ul>
        {error && <p role="alert" className="font-medium text-destructive">{error}</p>}
        <div className="mt-auto space-y-3">
          <Button onClick={download} disabled={pending || !!error} className="w-full gap-2">{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} Ladda ner avtalsförslag (PDF)</Button>
          <div className="space-y-1.5"><Label htmlFor="proposal-email">Partnerns e-post (valfritt)</Label><Input id="proposal-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={255} /></div>
          <Button variant="outline" onClick={openEmail} disabled={!!error} className="w-full gap-2"><Mail className="h-4 w-4" /> Öppna färdigt mejl</Button>
          <p className="text-xs text-muted-foreground">Mejlet öppnas i ditt mejlprogram. Bifoga den nedladdade PDF:en innan du skickar.</p>
        </div>
      </div>
    </div>
  </div>;
}
