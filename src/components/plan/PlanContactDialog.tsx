import { useEffect, useMemo, useState } from "react";
import { formContextBody } from "@/lib/sessionPages";
import { markThanksUrl, leaveThanksUrl, thanksKindForAdvisory } from "@/lib/thanksPages";
import ConsentVersionNote from "@/components/ConsentVersionNote";
import { cleanSelection } from "@/lib/helpRequests";
import { Link } from "react-router-dom";
import { z } from "zod";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useShortlist } from "@/contexts/ShortlistContext";
import { useBuyerContext, sizeLabel } from "@/lib/buyerContext";
import { recordPlanContact, usePlanMeta, planProductLabel } from "@/lib/d365Plan";
import { validateBusinessEmail } from "@/lib/validateBusinessEmail";
import { getTrackSession, getTrackSource } from "@/lib/track";
import { trackFunnelEvent } from "@/utils/trackFunnelEvent";
import { trackAdsContactConversion } from "@/utils/googleAdsConversion";
import { ADVISOR_BOOKING_URL } from "@/data/organization";
import { trackConsultationLead } from "@/lib/siteIntelligence";
import { contactLevelFor, trackContactLevel } from "@/lib/contactLevels";
import { readToolContext, toolsForSharedSections } from "@/lib/toolContext";
import { usePlan2027 } from "@/lib/plan2027/store";
import AdvisoryIntakeStep, { EMPTY_INTAKE, intakePayload, type IntakeState } from "@/components/advisory/AdvisoryIntakeStep";
import { INITIATIVE_TYPES, PHASES, artifactKindLabel, relationLabel } from "@/lib/plan2027/model";

export type PlanContactMode = "advisory" | "partners";

const FOCUS = ["Nästa steg i utvärderingen", "Vilken lösning som passar", "Partneralternativ", "Kostnader och budget", "AI och Copilot", "Något annat"];

const schema = z.object({
  name: z.string().trim().min(1, "Fyll i namn.").max(120),
  company: z.string().trim().min(1, "Fyll i företag.").max(200),
  email: z.string().trim().email("Ange en giltig e-postadress.").max(255),
  phone: z.string().trim().max(40).optional(),
  message: z.string().trim().max(3000).optional(),
});

/** optIn: delen följer bara med om besökaren själv kryssar i den (t.ex. ett annat initiativ än det frågan gäller). */
interface Section { key: string; label: string; lines: string[]; optIn?: boolean }

/** Sammanställer de delar av planen som kan delas. Inga tekniska fält eller mätdata. */
function usePlanSections(): Section[] {
  const meta = usePlanMeta();
  const buyer = useBuyerContext();
  const plan2027 = usePlan2027();
  return useMemo(() => {
    const sol = meta.solution;
    const out: Section[] = [];
    const org = [buyer.industry && `Bransch: ${buyer.industry}`, buyer.size && `Storlek: ${sizeLabel(buyer.size)}`].filter(Boolean) as string[];
    if (sol) out.push({ key: "situation", label: "Situation", lines: [sol.existingCustomer ? "Befintlig Dynamics 365-kund som vill utveckla lösningen" : `Utforskar ${sol.areaLabel}`] });
    const product = planProductLabel(buyer, meta);
    const solLines = [product && `Produkt: ${product}`, ...(sol?.complements || []).map((c) => `Komplettering: ${c.label}`)].filter(Boolean) as string[];
    if (solLines.length) out.push({ key: "losning", label: "Lösningsområde och produkt", lines: solLines });
    if (meta.needs.length) out.push({ key: "behov", label: "Identifierade behov", lines: meta.needs.slice(0, 12) });
    if (org.length) out.push({ key: "organisation", label: "Organisation", lines: org });
    if (sol?.aiSummary) out.push({ key: "ai", label: "AI och automation", lines: [sol.aiSummary] });
    if (sol?.implementationNote) out.push({ key: "inforande", label: "Införande", lines: [sol.implementationNote] });
    const done = [...(meta.completedSteps || []).map((c) => (c === "behovsguide" ? "Behovsguiden" : c)), ...plan2027.artifacts.map((c) => `${artifactKindLabel(c.kind)}: ${c.title}`)];
    if (done.length) out.push({ key: "genomfort", label: "Genomförda analyser", lines: done });
    // Varje initiativ är en egen del, så att en fråga om ett initiativ inte drar med sig de andra.
    for (const init of plan2027.initiatives) {
      const lines = [
        INITIATIVE_TYPES.find((t) => t.value === init.type)?.label,
        PHASES.find((p) => p.value === init.phase)?.label,
        ...plan2027.items.filter((i) => i.initiativeId === init.id).map((i) => `${relationLabel(i.kind, i.relation)}: ${i.label}`),
        ...plan2027.artifacts.filter((a) => a.initiativeIds.includes(init.id)).map((a) => `Underlag: ${a.title}`),
      ].filter(Boolean) as string[];
      out.push({ key: `initiativ:${init.id}`, label: `Initiativ: ${init.title}`, lines: lines.length ? lines : ["Inget sparat i initiativet ännu"], optIn: true });
      // Den egna beskrivningen av behovet är fritext och delas aldrig av sig själv, inte heller för initiativet frågan gäller.
      if (init.need) out.push({ key: `behov:${init.id}`, label: `Er beskrivning av behovet: ${init.title}`, lines: [init.need], optIn: true });
    }
    return out;
  }, [meta, buyer, plan2027]);
}

export type AdvisoryPlacement = "compare" | "partner_switch" | "needs_guide" | "tool_result" | "second_opinion" | "home" | "partner_search" | "expert_requirement" | "existing_dynamics" | "partner_relationship_review" | "solution_assessment" | "solution_advice" | "cost_help" | "next_step_help" | "isv_product_help" | "question" | "meeting_20min";
/** Var rådgivningen bokas. Följer med till bokningen (Advisory Booking) och mätningen, inga personuppgifter. */
export interface AdvisoryOrigin { placement: AdvisoryPlacement; cta: string; pageType: string }
export interface ContactTopic { title: string; description: string; helpWith: string; startEvent: string; submitEvent: string; extra?: Section; extras?: Section[]; metadata?: Record<string, unknown>; advisory?: AdvisoryOrigin; messageLabel?: string; doneTitle?: string; doneNotes?: string[]; showDoneSummary?: boolean; hideFocus?: boolean; sourcePage?: string; onlyOwnContext?: boolean; /** Förifylld text i meddelandefältet, t.ex. en vald exempelfråga. */ initialMessage?: string }
export type { Section as ContactSection };

export default function PlanContactDialog({ mode, onClose: closeDialog, topic, initiativeId }: { mode: PlanContactMode; onClose: () => void; topic?: ContactTopic; /** Initiativet frågan gäller. Övriga initiativ följer bara med om besökaren kryssar i dem. */ initiativeId?: string }) {
  const onClose = () => { leaveThanksUrl(); closeDialog(); };
  const { items } = useShortlist();
  const planSections = usePlanSections();
  const own = [...(topic?.extra ? [topic.extra] : []), ...(topic?.extras || [])];
  const ownKeys = new Set(own.map((s) => s.key));
  const sections = [...own, ...(topic?.onlyOwnContext ? [] : planSections.filter((s) => !ownKeys.has(s.key)))];
  const evType = topic?.advisory ? "advisory" as const : "engagement" as const;
  const advMeta = topic?.advisory ? { placement: topic.advisory.placement, cta: topic.advisory.cta, page_type: topic.advisory.pageType } : {};
  const [excluded, setExcluded] = useState<Record<string, boolean>>(() => Object.fromEntries(sections.filter((s) => s.optIn && s.key !== `initiativ:${initiativeId}`).map((s) => [s.key, true])));
  const [picked, setPicked] = useState<Record<string, boolean>>({});
  const [focus, setFocus] = useState("");
  const [f, setF] = useState({ name: "", company: "", email: "", phone: "", message: topic?.initialMessage ?? "" });
  const [approve, setApprove] = useState(false);
  const [intakeState, setIntakeState] = useState<IntakeState>(EMPTY_INTAKE);
  const [sentIntake, setSentIntake] = useState<string | null>(null);
  const [intakeReload, setIntakeReload] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<{ partners: string[]; intros: string[] } | null>(null);
  const advisory = mode === "advisory";
  /** Steget för större rådgivningsuppdrag finns bara i "Ställ en fråga till Thomas". */
  const offerIntake = advisory && topic?.advisory?.placement === "question";

  useEffect(() => {
    trackFunnelEvent({ event_type: evType, event_name: topic ? topic.startEvent : advisory ? "advisory_started" : "partner_contact_started", metadata: { shortlist: items.length, ...topic?.metadata, ...advMeta } });
    if (sections.length) trackFunnelEvent({ event_type: "engagement", event_name: "share_preview_viewed", metadata: { mode, sections: sections.length } });
    trackContactLevel("started", advisory ? contactLevelFor(topic?.advisory?.placement ?? "plan") : "partner", { placement: topic?.advisory?.placement ?? (advisory ? "plan" : null), page_type: topic?.advisory?.pageType ?? null });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const chosen = items.filter((i) => picked[i.slug]);
  const chosenVerified = chosen.filter((i) => i.verified);
  const chosenBasic = chosen.filter((i) => !i.verified);
  const shared = sections.filter((s) => !excluded[s.key]);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((s) => ({ ...s, [k]: e.target.value }));
  const recipients = advisory ? "d365.se" : [
    chosenVerified.length ? chosenVerified.map((p) => p.name).join(", ") : "",
    chosenBasic.length ? `d365.se (introduktion till ${chosenBasic.map((p) => p.name).join(", ")})` : "",
  ].filter(Boolean).join(" och ");

  const togglePartner = (slug: string, v: boolean) => {
    setPicked((s) => ({ ...s, [slug]: v }));
    if (v) trackFunnelEvent({ event_type: "engagement", event_name: "partner_selected_for_contact", metadata: { partner: slug } });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!advisory && !chosen.length) return setError("Välj minst en partner som ska få ert underlag.");
    const parsed = schema.safeParse(f);
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    const emailErr = validateBusinessEmail(parsed.data.email);
    if (emailErr) return setError(emailErr);
    const intake = offerIntake ? intakePayload(intakeState) : { intake: null };
    if (intake.error) return setError(intake.error);
    if (!approve) return setError("Bekräfta att ni godkänner delningen innan ni skickar.");
    setSending(true);
    try {
      const project: Record<string, unknown> = Object.fromEntries(shared.map((s) => [s.label, s.lines]));
      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/submit-inquiry`, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
        body: JSON.stringify({
          inquiry_type: advisory ? "fraga" : "kortlista", advisory,
          contact_name: parsed.data.name, email: parsed.data.email, company: parsed.data.company,
          phone: parsed.data.phone || null, message: parsed.data.message || null,
          help_with: topic ? [topic.helpWith, focus].filter(Boolean).join(": ") : advisory ? focus || null : "Partnerdialog från Min D365-plan",
          project, include_project: shared.length > 0, privacy_ack: true,
          partners: advisory ? [] : chosen.map((p) => ({ slug: p.slug, name: p.name, consent: true })),
          advisory_context: advisory && topic?.advisory ? { placement: topic.advisory.placement, cta: topic.advisory.cta, page_type: topic.advisory.pageType, page_path: typeof window !== "undefined" ? window.location.pathname : null, selection: cleanSelection(topic.metadata) } : null,
          ...(intake.intake ? { intake: intake.intake } : {}),
          ...formContextBody(),
          ...(topic?.onlyOwnContext ? { tool_context: toolsForSharedSections(readToolContext(), shared.map(s => s.key)) } : {}),
          ...(topic?.sourcePage ? { source_page: topic.sourcePage } : {}),
          ...getTrackSource(), session_id: getTrackSession(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) { if (intake.intake && (res.status === 409 || res.status === 400)) setIntakeReload((n) => n + 1); setError(data.error || "Något gick fel. Försök igen."); setSending(false); return; }
      trackAdsContactConversion(advisory ? "advisory" : "plan_partner_contact");
      if (advisory) {
        recordPlanContact("advisory");
        trackConsultationLead("email_cta_thomas");
        trackFunnelEvent({ event_type: evType, event_name: topic ? topic.submitEvent : "advisory_submitted", metadata: { sections: shared.length, ...topic?.metadata, ...advMeta } });
        trackContactLevel("submitted", contactLevelFor(topic?.advisory?.placement ?? "plan"), { placement: topic?.advisory?.placement ?? "plan", page_type: topic?.advisory?.pageType ?? null });
      }
      // Grundprofiler finns inte alltid med namn i backend; visa kortlistans namn i stället för slug.
      const nameOf = (s: string) => chosen.find((p) => p.slug === s || p.name === s)?.name || s;
      const sent: string[] = (data.partners || []).map(nameOf);
      const intros: string[] = (data.intros || []).map(nameOf);
      if (!advisory) {
        if (sent.length) recordPlanContact("partner", sent);
        if (intros.length) recordPlanContact("intro", intros);
        if (sent.length) trackFunnelEvent({ event_type: "engagement", event_name: "partner_request_submitted", metadata: { count: sent.length, sections: shared.length } });
        if (intros.length) trackFunnelEvent({ event_type: "engagement", event_name: "basic_profile_intro_requested", metadata: { count: intros.length } });
        if (sent.length || intros.length) trackContactLevel("submitted", "partner", { placement: "plan", partner_count: sent.length + intros.length });
      }
      setSentIntake(intake.intake?.confidentiality ?? null);
      if (intake.intake) trackFunnelEvent({ event_type: evType, event_name: "advisory_intake_submitted", metadata: { ...advMeta, confidentiality: intake.intake.confidentiality } });
      setDone({ partners: sent, intros });
      markThanksUrl(advisory ? thanksKindForAdvisory(topic?.advisory?.placement) : "partnermatchning");
    } catch {
      setError("Något gick fel. Försök igen.");
    }
    setSending(false);
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto">
        {done ? (
          <div className="space-y-4 py-2">
            <DialogHeader>
              <DialogTitle>{topic?.doneTitle || (advisory ? "Ert underlag är skickat till d365.se" : "Er förfrågan är skickad")}</DialogTitle>
              <DialogDescription>Ni får en bekräftelse på e-post.</DialogDescription>
            </DialogHeader>
            {topic?.showDoneSummary && shared.length > 0 && <section className="rounded-md border border-border bg-muted/40 p-3 text-sm">
              <p className="font-semibold">Registrerat behov</p>
              <ul className="mt-2 space-y-1">{shared.map((s) => <li key={s.key}><span className="font-medium">{s.label}:</span> <span className="text-muted-foreground">{s.lines.join(" · ")}</span></li>)}</ul>
            </section>}
            {topic?.doneNotes?.length ? <ul className="list-disc space-y-1 pl-5 text-sm">{topic.doneNotes.map((n) => <li key={n}>{n}</li>)}</ul> : advisory ? <p className="text-sm">d365.se går igenom ert underlag och hör av sig. Inget har skickats till någon partner.</p> : <ul className="space-y-1 text-sm">
              {done.partners.length > 0 && <li>Förfrågan skickad till: <strong>{done.partners.join(", ")}</strong>. Partnern kontaktar er direkt.</li>}
              {done.intros.length > 0 && <li>Introduktion begärd via d365.se för: <strong>{done.intros.join(", ")}</strong>. Era uppgifter har inte skickats till dem.</li>}
            </ul>}
            {advisory && sentIntake && <section className="rounded-md border border-border bg-muted/40 p-4 text-sm" data-testid="intake-booking">
              <p className="font-semibold">Nästa steg: boka ett första samtal</p>
              <p className="mt-1 text-muted-foreground">{sentIntake === "accepted" ? "Ni har godkänt sekretessavtalet. Det börjar gälla när Thomas har godkänt samma version, och då får ni en kopia per e-post." : sentIntake === "requested" ? "Thomas återkommer med sekretessavtalet före mötet." : "Ni har inte begärt något sekretessavtal."} Välj en tid som passar er, 20 minuter och kostnadsfritt.</p>
              <Button asChild className="mt-3"><a href={ADVISOR_BOOKING_URL} target="_blank" rel="noopener noreferrer" onClick={() => { trackConsultationLead("bookings_20min_thomas"); trackFunnelEvent({ event_type: evType, event_name: "advisory_meeting_link_clicked", metadata: { ...advMeta, intake: true } }); }}>Välj en tid i Thomas kalender</a></Button>
            </section>}
            {advisory && !sentIntake && <p className="rounded-md border border-border bg-muted/40 p-3 text-sm">{topic?.advisory?.placement === "question" ? "Vill ni hellre bolla muntligt eller gå igenom frågan tillsammans? " : "Vill ni hellre ses direkt? "}<a href={ADVISOR_BOOKING_URL} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4" onClick={() => { trackConsultationLead("bookings_20min_thomas"); trackFunnelEvent({ event_type: evType, event_name: "advisory_meeting_link_clicked", metadata: { ...advMeta } }); }}>Välj en tid i Thomas kalender</a>{topic?.advisory?.placement === "question" ? " (20 min, kostnadsfritt)." : ". Annars hör vi av oss utifrån det ni skickat."}</p>}
            <p className="text-sm text-muted-foreground">Det här är en skickad förfrågan, ingen bekräftad dialog. Status syns i Min D365-plan. Inget skickas till andra partners utan ert godkännande.</p>
            <Button onClick={onClose}>{topic ? "Stäng" : "Tillbaka till planen"}</Button>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{topic ? topic.title : advisory ? "Prata med d365.se om ert behov" : "Kontakta mina valda partners"}</DialogTitle>
              <DialogDescription>
                {topic ? topic.description : advisory
                  ? "Resonera med oss om lösning, partner eller kompetens utifrån er situation. Kostnadsfritt och utan förpliktelser. Ingen partner kontaktas."
                  : "Välj vilka av era sparade partners som ska få ert underlag. Ni bestämmer själva, och inget skickas till andra partners."}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={submit} className="space-y-5" noValidate>
              {!advisory && <fieldset className="space-y-2">
                <legend className="text-sm font-semibold mb-1">Mottagare (inga är förvalda)</legend>
                {items.map((p) => (
                  <label key={p.slug} className="flex items-start gap-3 rounded-md border border-border p-3 text-sm cursor-pointer">
                    <Checkbox checked={!!picked[p.slug]} onCheckedChange={(v) => togglePartner(p.slug, v === true)} className="mt-0.5" />
                    <span><span className="font-medium">{p.name}</span> <span className="text-xs text-muted-foreground">{p.verified ? "Verifierad partner: får förfrågan direkt via d365.se" : "Grundprofil: d365.se tar emot en introduktionsförfrågan först, inga uppgifter skickas till partnern"}</span></span>
                  </label>
                ))}
                {chosenVerified.length > 0 && chosenBasic.length > 0 && <p className="text-xs text-muted-foreground">Kontaktvägarna skiljer sig: verifierade partners får er förfrågan direkt, för grundprofiler begär ni en introduktion via d365.se.</p>}
              </fieldset>}

              {advisory && !topic?.hideFocus && <div>
                <Label htmlFor="pc-focus">Vad vill ni främst ha hjälp med?</Label>
                <select id="pc-focus" className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={focus} onChange={(e) => setFocus(e.target.value)}>
                  <option value="">Välj (valfritt)</option>{FOCUS.map((x) => <option key={x}>{x}</option>)}
                </select>
              </div>}

              <div className="grid gap-4 sm:grid-cols-2">
                <div><Label htmlFor="pc-name">Namn *</Label><Input id="pc-name" value={f.name} onChange={set("name")} maxLength={120} /></div>
                <div><Label htmlFor="pc-company">Företag *</Label><Input id="pc-company" value={f.company} onChange={set("company")} maxLength={200} /></div>
                <div><Label htmlFor="pc-email">E-post (företag) *</Label><Input id="pc-email" type="email" value={f.email} onChange={set("email")} maxLength={255} /></div>
                <div><Label htmlFor="pc-phone">Telefon (valfritt)</Label><Input id="pc-phone" value={f.phone} onChange={set("phone")} maxLength={40} /></div>
              </div>
              <div><Label htmlFor="pc-msg">{topic?.messageLabel || "Egen kommentar (valfritt)"}</Label><Textarea id="pc-msg" value={f.message} onChange={set("message")} maxLength={3000} rows={3} /></div>

              {offerIntake && <AdvisoryIntakeStep state={intakeState} onChange={setIntakeState} reload={intakeReload} />}

              <section className="rounded-md border border-border bg-muted/40 p-3 text-sm">
                <p className="font-semibold">Det här underlaget kommer att delas</p>
                {sections.length === 0 ? <p className="mt-1 text-muted-foreground">Planen innehåller inget underlag ännu. Ni kan ändå skicka, med era kontaktuppgifter och kommentar.</p> : <>
                  <p className="mt-1 text-xs text-muted-foreground">Avmarkera delar ni inte vill dela.</p>
                  <ul className="mt-2 space-y-2">
                    {sections.map((s) => <li key={s.key}>
                      <label className="flex items-start gap-2 cursor-pointer">
                        <Checkbox checked={!excluded[s.key]} onCheckedChange={(v) => setExcluded((x) => ({ ...x, [s.key]: v !== true }))} className="mt-0.5" />
                        <span><span className="font-medium">{s.label}:</span> <span className="text-muted-foreground">{s.lines.join(" · ")}</span></span>
                      </label>
                    </li>)}
                  </ul>
                </>}
              </section>

              {advisory && <p className="rounded-md border border-border bg-secondary/40 p-3 text-xs text-muted-foreground">Rådgivningen är kostnadsfri för er och ingen partner behöver delta. Inget delas med någon partner utan ert uttryckliga godkännande.</p>}
              <p className="text-xs text-muted-foreground">Dynamic Factory, som ger ut d365.se, är personuppgiftsansvarig. Läs mer i <Link to="/dataskydd/" className="underline" target="_blank">dataskyddspolicyn</Link>.</p>
              <label className="flex items-start gap-2 text-sm cursor-pointer rounded-md border border-border p-3">
                <Checkbox checked={approve} onCheckedChange={(v) => setApprove(v === true)} className="mt-0.5" />
                <span>Jag godkänner att mina kontaktuppgifter{shared.length ? " och det markerade underlaget" : ""} skickas till {recipients || "de partners jag väljer ovan"}.</span>
              </label>
              <ConsentVersionNote />
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <div className="flex flex-wrap gap-3">
                <Button type="submit" disabled={sending}>{sending ? "Skickar…" : advisory ? "Skicka till d365.se" : "Skicka förfrågan"}</Button>
                <Button type="button" variant="ghost" onClick={onClose}>Avbryt</Button>
              </div>
              <p className="text-xs text-muted-foreground">{advisory ? "Inga partners kontaktar er utan ert uttryckliga godkännande. Thomas Laine går själv igenom ert underlag." : "Bara de partners ni själva valt får er förfrågan. Inga andra kontaktar er."}</p>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
