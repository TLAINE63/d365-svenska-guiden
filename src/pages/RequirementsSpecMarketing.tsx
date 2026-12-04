import NewsletterSignup from "@/components/NewsletterSignup";
import ToolResultNextStep from "@/components/tools/ToolResultNextStep";
import { useKravProfileSync } from "@/lib/kravProfile";
import DownloadContactOptIn from "@/components/DownloadContactOptIn";
import { EMPTY_DOWNLOAD_CONSENT, downloadConsentBody, downloadConsentError, type DownloadConsent } from "@/lib/downloadConsent";
import { useToolResultSignal } from "@/hooks/useToolResultSignal";
import { markDownloadUrl } from "@/lib/thanksPages";
import { createKravJourney, readPrefillAreas } from "@/lib/calcToKrav";
import { useState, useEffect } from "react";
import { newsAttributionForLead } from "@/utils/newsAttribution";
import { trackFunnelEvent } from "@/utils/trackFunnelEvent";
import { useLocation } from "react-router-dom";
import heroKravspecMarketing from "@/assets/hero-kravspec-marketing.jpg";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import RelatedPages, { requirementsCrmRelatedPages } from "@/components/RelatedPages";
import SuggestedPartnersCTA from "@/components/SuggestedPartnersCTA";
import SendUnderlagToPartners from "@/components/SendUnderlagToPartners";
import AdvisoryOffer from "@/components/advisory/AdvisoryOffer";
import { ADVISORY_CTA } from "@/lib/advisory";
import IsvAddonSuggestions, { type SelectedIsvAddon } from "@/components/IsvAddonSuggestions";
import { usePartners } from "@/hooks/usePartners";
import { pickSuggestedPartners } from "@/lib/suggestPartners";
import { toCompanySizeBucket } from "@/lib/companySizeBucket";
import { buildCompareUrl } from "@/lib/compareUrl";
import SEOHead from "@/components/SEOHead";
import { BreadcrumbSchema, SoftwareApplicationSchema } from "@/components/StructuredData";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { invokeWithRetry } from "@/utils/invokeWithRetry";
import { useToast } from "@/hooks/use-toast";
import { generateRequirementsSpec, type RequirementsData } from "@/utils/generateRequirementsSpec";
import { allIndustries, companySizes } from "@/data/partners";
import {
  ArrowLeft, ArrowRight, FileText, Download,
  Users, Target, BarChart3, Zap, Link2, Mail,
  CheckCircle2, Loader2, Eye, Lock, MousePointer,
  Globe, Workflow, UserCheck,
} from "lucide-react";

const breadcrumbs = [
  { name: "Hem", url: "https://d365.se" },
  { name: "CRM", url: "https://d365.se/crm" },
  { name: "Kravspecifikation Marketing", url: "https://d365.se/kravspecifikation-marketing" },
];

const areaOptions = [
  { id: "segments", label: "Segment & Målgrupper", icon: Users },
  { id: "journeys", label: "Kundresor & Automation", icon: Workflow },
  { id: "email", label: "E-postkampanjer", icon: Mail },
  { id: "events_mgmt", label: "Event & Webinarier", icon: Globe },
  { id: "forms_pages", label: "Formulär & Landningssidor", icon: MousePointer },
  { id: "lead_scoring", label: "Lead Scoring & Kvalificering", icon: Target },
  { id: "consent", label: "Samtycke & GDPR", icon: UserCheck },
  { id: "analytics", label: "Analys & Attribution", icon: BarChart3 },
  { id: "personalization", label: "Personalisering & AI", icon: Zap },
  { id: "integration", label: "Integrationer", icon: Link2 },
];

const RequirementsSpecMarketing = () => {
  const { toast } = useToast();
  // Anonym mätning: startad, slutförd och vidare till partnerurval/förfrågan.
  const [kj] = useState(() => createKravJourney("marketing"));
  const { data: partnersList = [] } = usePartners();
  const location = useLocation();
  const prefilledIndustry = (location.state as { industry?: string } | null)?.industry || new URLSearchParams(location.search).get("bransch") || undefined;
  const isValidPrefill = !!prefilledIndustry && allIndustries.includes(prefilledIndustry);
  const [step, setStep] = useState(isValidPrefill ? 2 : 1);
  const totalSteps = 4;

  useEffect(() => {
    trackFunnelEvent({ event_type: "analysis_start", event_name: "kravspec_marketing" });
  }, []);

  useEffect(() => {
    if (step === totalSteps) {
      trackFunnelEvent({ event_type: "analysis_complete", event_name: "kravspec_marketing" });
    }
  }, [step]);


  const [industry, setIndustry] = useState<string>(isValidPrefill ? prefilledIndustry! : "");
  const [companySize, setCompanySize] = useState<string>("");
  const [selectedAreas, setSelectedAreas] = useState<string[]>(() => readPrefillAreas(location.search, areaOptions.map((o) => o.id)));
  const fromCalc = new URLSearchParams(location.search).get("kalla") === "kalkyl" && selectedAreas.length > 0;
  useKravProfileSync({ product: "marketing", industries: allIndustries, sizes: companySizes, areaIds: areaOptions.map((o) => o.id), industry, setIndustry, companySize, setCompanySize, areas: selectedAreas, setAreas: setSelectedAreas, step, setStep });

  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<RequirementsData | null>(null);
  useToolResultSignal({ base: "/kravspecifikation-marketing", hasResult: step === 4 && !!result, object: "kravspec-marketing", tool: "kravspec-marketing", hasStarted: !!industry || step > 1 });
  const [isvAddons, setIsvAddons] = useState<SelectedIsvAddon[]>([]);
  const isvAddonText = isvAddons.length
    ? `Valda tilläggslösningar att offerera: ${isvAddons.map((a) => `${a.name} (${a.vendor})`).join(", ")}\n\n`
    : "";
  const [email, setEmail] = useState("");
  const [optIn, setOptIn] = useState<DownloadConsent>(EMPTY_DOWNLOAD_CONSENT);
  const [isDownloading, setIsDownloading] = useState(false);
  const [hasDownloaded, setHasDownloaded] = useState(false);

  const toggleArea = (id: string) => {
    setSelectedAreas((prev) =>
      prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]
    );
  };

  const canProceed = () => {
    switch (step) {
      case 1: return !!industry;
      case 2: return !!companySize;
      case 3: return selectedAreas.length > 0;
      default: return true;
    }
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const data = await invokeWithRetry("generate-requirements", { product: "marketing", industry, companySize, areas: selectedAreas });
      setResult(data);
      kj.started();
      kj.completed(selectedAreas.length);
      setStep(4);
    } catch (err: any) {
      console.error("Generation error:", err);
      toast({
        title: "Kunde inte generera kravspecifikation",
        description: err.message || "Försök igen om en stund",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = async () => {
    if (!result) return;
    if (!email) {
      toast({ title: "Ange din e-postadress", variant: "destructive" });
      return;
    }
    const optErr = downloadConsentError(optIn, true);
    if (optErr) { toast({ title: optErr, variant: "destructive" }); return; }
    setIsDownloading(true);
    try {
      await supabase.functions.invoke("submit-lead", {
        body: {
          ...newsAttributionForLead(),
          ...downloadConsentBody(optIn),
          email,
          company_name: (optIn.consent && optIn.company.trim()) || "Kravspecifikation Download",
          contact_name: (optIn.consent && optIn.name.trim()) || email.split("@")[0] || "Lead",
          source_page: "/kravspecifikation-marketing",
          source_type: "requirements_spec",
          industry: result.industry,
          company_size: result.companySize,
          selected_product: "Dynamics 365 Customer Insights (Marketing)",
          message: `Laddat ner kravspecifikation: Dynamics 365 Customer Insights (Marketing) - ${result.industry}`,
        },
      });

      const sugg = pickSuggestedPartners(partnersList, { product: "sales", industry: result.industry, companySize: toCompanySizeBucket(companySize), limit: 5 });
      const origin = typeof window !== "undefined" ? window.location.origin : "https://d365.se";
      await generateRequirementsSpec(result, false, {
        ...(sugg.length > 0
          ? {
              suggestedPartners: sugg.map((p) => ({ name: p.name, slug: p.slug, positioning: (p as any).positioning_statement || p.description || "" })),
              suggestedCompareUrl: origin + buildCompareUrl(sugg.map((p) => p.slug)),
            }
          : {}),
        isvAddons: isvAddons.length
          ? isvAddons.map((a) => ({ name: a.name, vendor: a.vendor, category: a.category, shortDescription: a.shortDescription }))
          : undefined,
      });
      setHasDownloaded(true);
      toast({ title: "Kravspecifikationen har laddats ner!" });
      markDownloadUrl("kravspec-marketing");
    } catch (err: any) {
      console.error("Download error:", err);
      toast({
        title: "Nedladdningen misslyckades",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setIsDownloading(false);
    }
  };

  const categoryLabels: Record<string, string> = {
    segments: "Segment & Målgrupper",
    journeys: "Kundresor & Automation",
    email: "E-postkampanjer",
    events_mgmt: "Event & Webinarier",
    forms_pages: "Formulär & Landningssidor",
    lead_scoring: "Lead Scoring & Kvalificering",
    consent: "Samtycke & GDPR",
    analytics: "Analys & Attribution",
    personalization: "Personalisering & AI",
    integration: "Integrationer",
  };

  const priorityColors: Record<string, string> = {
    must: "bg-destructive/10 text-destructive border-destructive/20",
    should: "bg-warning/10 text-warning-foreground border-warning/20",
    could: "bg-muted text-muted-foreground border-border",
  };

  const priorityLabels: Record<string, string> = {
    must: "Måste ha",
    should: "Bör ha",
    could: "Kan ha",
  };

  return (
    <>
      <SEOHead
        title="Kravspecifikation för Dynamics 365 Marketing | d365.se"
        description="Skräddarsydd kravspec för Customer Insights (Marketing) – AI-berikade branschanpassade krav. Ett jämförbart underlag för partnerdialogen."
        canonicalPath="/kravspecifikation-marketing"
      />
      <BreadcrumbSchema items={breadcrumbs} />
      <SoftwareApplicationSchema
        name="Kravspecifikation Marketing Automation"
        description="Webbaserat verktyg som skapar en kravspecifikation för marketing automation och Dynamics 365 Customer Insights (Marketing)."
        url="https://d365.se/kravspecifikation-marketing"
      />
      <Navbar />
      <main className="min-h-screen bg-background pb-12">
        <div className="relative bg-cover bg-center pt-24 lg:pt-32 pb-10 mb-8" style={{ backgroundImage: `url(${heroKravspecMarketing})` }}>
          <div className="absolute inset-0 bg-black/60" />
          <div className="relative container mx-auto max-w-6xl px-4 sm:px-6">
            <div className="inline-flex items-center gap-2 bg-white/20 text-white px-4 py-2 rounded text-sm font-medium mb-4">
              <FileText className="h-4 w-4" />
              Kravspecifikation – Marketing
            </div>
            <h1 className="text-3xl md:text-4xl font-bold text-white mb-3">
              Kravspecifikation för Marknad
            </h1>
            <p className="text-white/80 max-w-2xl">
              Få en övergripande kravspecifikation för marknadsautomation och kundresor anpassad efter din bransch.
              AI-berikad med branschspecifika krav och KPI:er.
            </p>
          </div>
        </div>
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">

          {step < 4 && (
            <div className="mb-8">
              <div className="flex items-center justify-between text-sm text-muted-foreground mb-2">
                <span>Steg {step} av {totalSteps - 1}</span>
                <div className="flex items-center gap-3">
                  <span>{Math.round((step / (totalSteps - 1)) * 100)}%</span>
                  {step < 3 ? (
                    <Button onClick={() => { kj.started(); setStep((s) => s + 1); }} size="sm" disabled={!canProceed()}>
                      Nästa <ArrowRight className="ml-1 h-4 w-4" />
                    </Button>
                  ) : (
                    <Button onClick={handleGenerate} size="sm" disabled={!canProceed() || isGenerating}>
                      {isGenerating ? <><Loader2 className="mr-1 h-4 w-4 animate-spin" /> Genererar...</> : <><FileText className="mr-1 h-4 w-4" /> Generera</>}
                    </Button>
                  )}
                </div>
              </div>
              <Progress value={(step / (totalSteps - 1)) * 100} className="h-2" />
            </div>
          )}

          {step === 1 && (
            <div className="space-y-6">
              <h2 className="text-xl font-semibold text-foreground">Välj bransch</h2>
              <p className="text-sm text-muted-foreground">
                Branschen påverkar vilka specialkrav och KPI:er som inkluderas i din marknadsföringskravspecifikation.
              </p>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {allIndustries.map((ind) => (
                  <button
                    key={ind}
                    onClick={() => setIndustry(ind)}
                    className={`p-3 rounded-lg border text-left text-sm transition-all ${
                      industry === ind
                        ? "border-primary bg-primary/10 text-primary font-medium"
                        : "border-border bg-card text-foreground hover:border-primary/50"
                    }`}
                  >
                    {ind}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <h2 className="text-xl font-semibold text-foreground">Antal marknadsmedarbetare / användare</h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {companySizes.map((size) => (
                  <button
                    key={size}
                    onClick={() => setCompanySize(size)}
                    className={`p-4 rounded-lg border text-center text-sm transition-all ${
                      companySize === size
                        ? "border-primary bg-primary/10 text-primary font-medium"
                        : "border-border bg-card text-foreground hover:border-primary/50"
                    }`}
                  >
                    {size} medarbetare
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              {fromCalc && (
                <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 text-sm text-foreground">
                  Förifyllt från din kostnadskalkyl: {selectedAreas.length} funktionsområden förkryssade. Du kan ändra allt.
                </div>
              )}
              <h2 className="text-xl font-semibold text-foreground">Vilka funktionsområden är relevanta?</h2>
              <p className="text-sm text-muted-foreground">
                {fromCalc ? "Vi har markerat de områden som din kalkyl pekar på. Lägg till eller ta bort och gå sedan vidare." : "Välj de områden du vill inkludera i kravspecifikationen."}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {areaOptions.map((area) => {
                  const Icon = area.icon;
                  const isSelected = selectedAreas.includes(area.id);
                  return (
                    <button
                      key={area.id}
                      onClick={() => toggleArea(area.id)}
                      className={`p-4 rounded-lg border flex items-center gap-3 text-left transition-all ${
                        isSelected
                          ? "border-primary bg-primary/10"
                          : "border-border bg-card hover:border-primary/50"
                      }`}
                    >
                      <div className={`p-2 rounded-md ${isSelected ? "bg-primary/20" : "bg-muted"}`}>
                        <Icon className={`h-5 w-5 ${isSelected ? "text-primary" : "text-muted-foreground"}`} />
                      </div>
                      <span className={`font-medium text-sm ${isSelected ? "text-primary" : "text-foreground"}`}>
                        {area.label}
                      </span>
                      {isSelected && <CheckCircle2 className="h-5 w-5 text-primary ml-auto" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 4 && result && (
            <div className="space-y-8">
              <Card className="border-primary/30 bg-primary/5">
                <CardContent className="p-6">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                      <h2 className="text-xl font-semibold text-foreground mb-1">
                        Kravspecifikation – Marknad
                      </h2>
                      <p className="text-sm text-muted-foreground">
                        {result.industry} | {result.companySize} medarbetare | {result.baseRequirements.length} funktionsområden
                      </p>
                    </div>
                    <Badge variant="outline" className="border-primary/30 text-primary">
                      <Eye className="h-3 w-3 mr-1" /> Förhandsvisning
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              {result.baseRequirements.map((req) => (
                <Card key={req.category}>
                  <CardContent className="p-6">
                    <h3 className="text-lg font-semibold text-foreground mb-4">
                      {categoryLabels[req.category] || req.category}
                    </h3>
                    {req.sections.map((section) => (
                      <div key={section.area} className="mb-4 last:mb-0">
                        <h4 className="text-sm font-semibold text-foreground mb-2">{section.area}</h4>
                        <ul className="space-y-1">
                          {section.items.map((item, i) => (
                            <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                              <span className="text-primary mt-1.5 block w-1.5 h-1.5 rounded bg-primary flex-shrink-0" />
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              ))}

              {result.aiEnrichment.industryRequirements.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                    Branschspecifika krav – {result.industry}
                    <Badge variant="secondary" className="text-xs">AI-genererat</Badge>
                  </h3>
                  {result.aiEnrichment.industryRequirements.map((req, i) => (
                    <Card key={i} className="mb-3">
                      <CardContent className="p-5">
                        <div className="flex items-center gap-2 mb-2">
                          <h4 className="text-sm font-semibold text-foreground">{req.area}</h4>
                          <Badge className={`text-xs ${priorityColors[req.priority] || ""}`}>
                            {priorityLabels[req.priority] || req.priority}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground italic mb-3">{req.rationale}</p>
                        <ul className="space-y-1">
                          {req.items.map((item, j) => (
                            <li key={j} className="text-sm text-muted-foreground flex items-start gap-2">
                              <span className="mt-1.5 block w-1.5 h-1.5 rounded bg-primary flex-shrink-0" />
                              {item}
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}

              {result.aiEnrichment.kpis.length > 0 && (
                <Card className="relative overflow-hidden">
                  <CardContent className="p-6">
                    <h3 className="text-lg font-semibold text-foreground mb-4">Föreslagna KPI:er</h3>
                    {result.aiEnrichment.kpis.slice(0, 2).map((kpi, i) => (
                      <div key={i} className="mb-3 last:mb-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm text-foreground">{kpi.name}</span>
                          <span className="text-xs text-primary font-medium">Mål: {kpi.target}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">{kpi.description}</p>
                      </div>
                    ))}
                    {result.aiEnrichment.kpis.length > 2 && (
                      <div className="absolute bottom-0 left-0 right-0 h-20 bg-gradient-to-t from-card to-transparent flex items-end justify-center pb-4">
                        <span className="text-sm text-muted-foreground flex items-center gap-1">
                          <Lock className="h-3 w-3" />
                          +{result.aiEnrichment.kpis.length - 2} KPI:er i den fullständiga PDF:en
                        </span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              <Card className="border-[hsl(var(--line-dark))] bg-[hsl(var(--hero-dark))] text-white">
                {hasDownloaded && <NewsletterSignup placement="download" />}
                <ToolResultNextStep onDownloaded={() => setHasDownloaded(true)} tool="krav_marketing" className="mb-6" entry={{ label: "Kravspecifikation Marketing", industry, values: { Storlek: companySize, "Områden": selectedAreas.join(", ") } }} />
                <CardContent className="p-6">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg text-white mb-1">
                        Ladda ner komplett kravspecifikation (PDF)
                      </h3>
                      <p className="text-sm text-white/75">
                        Inkluderar alla funktionskrav, branschkrav, KPI:er och integrationsförslag.
                      </p>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                      <Input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="din@epost.se"
                        className="sm:w-48 bg-white text-foreground placeholder:text-muted-foreground border-white/20"
                        disabled={isDownloading}
                      />
                      <Button
                        onClick={handleDownload}
                        disabled={isDownloading || !email}
                        className="whitespace-nowrap bg-[hsl(var(--cta-orange))] hover:bg-[hsl(var(--cta-orange-hover))] text-white"
                      >
                        {isDownloading ? (
                          <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Laddar...</>
                        ) : (
                          <><Download className="mr-2 h-4 w-4" /> Ladda ner PDF</>
                        )}
                      </Button>
                    </div>
                  </div>
                  <div className="mt-4"><DownloadContactOptIn idPrefix="kravspec" dark askName askCompany value={optIn} onChange={setOptIn} disabled={isDownloading} /></div>
                </CardContent>
              </Card>

              <IsvAddonSuggestions
                scope="customer-insights"
                industry={result.industry || industry}
                areas={selectedAreas}
                selected={isvAddons}
                onChange={setIsvAddons}
              />

              <SendUnderlagToPartners
                onSent={() => kj.toPartners("send_underlag")}
                sourcePage="/kravspecifikation-marketing"
                assessmentType={"kravspec_marketing"}
                products={["sales"]}
                industry={result.industry || industry}
                companySize={companySize}
                underlagSummary={isvAddonText + `Kravspecifikation – ${result.industry}

Företagsstorlek: ${companySize}
Valda områden: ${selectedAreas.join(", ")}

${
                  result.aiEnrichment?.industryRequirements
                    ?.map((r) => `• ${r.area} (${r.priority}): ${r.items.slice(0, 3).join("; ")}`)
                    .join("\n") || ""
                }`}
                resultUrl={typeof window !== "undefined" ? window.location.href : undefined}
              />
              <AdvisoryOffer
                variant="compact"
                placement="tool_result"
                pageType="requirements"
                cta={ADVISORY_CTA.tool_result}
                text="Vill ni gå igenom kravunderlaget med en rådgivare innan ni skickar det till partners?"
                sections={[{ key: "kravunderlag", label: "Kravunderlag", lines: [`Kravspecifikation: Dynamics 365 Customer Insights (Marketing)`, ...(result.industry || industry ? [`Bransch: ${result.industry || industry}`] : []), ...(companySize ? [`Företagsstorlek: ${companySize}`] : []), `${selectedAreas.length} valda funktionsområden`] }]}
                metadata={{ tool: "RequirementsSpecMarketing" }}
              />

              <div className="text-center">
                <Button variant="ghost" onClick={() => { setStep(1); setResult(null); }}>
                  <ArrowLeft className="mr-2 h-4 w-4" /> Skapa ny kravspecifikation
                </Button>
              </div>
            </div>
          )}

          {step < 4 && (
            <div className="flex justify-between mt-8">
              <Button
                variant="outline"
                onClick={() => setStep((s) => s - 1)}
                disabled={step === 1}
              >
                <ArrowLeft className="mr-2 h-4 w-4" /> Tillbaka
              </Button>

              {step < 3 ? (
                <Button onClick={() => { kj.started(); setStep((s) => s + 1); }} disabled={!canProceed()}>
                  Nästa <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              ) : (
                <Button onClick={handleGenerate} disabled={!canProceed() || isGenerating}>
                  {isGenerating ? (
                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Genererar...</>
                  ) : (
                    <><FileText className="mr-2 h-4 w-4" /> Generera en kravspecifikation</>
                  )}
                </Button>
              )}
            </div>
          )}
        </div>
      </main>
      <RelatedPages heading="Nästa steg i CRM-köpresan" pages={requirementsCrmRelatedPages} />
      {result && <SuggestedPartnersCTA onAction={kj.toPartners} product="sales" industry={result.industry || industry} companySize={toCompanySizeBucket(companySize)} />}
      <Footer />
    </>
  );
};

export default RequirementsSpecMarketing;
