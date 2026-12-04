import NewsletterSignup from "@/components/NewsletterSignup";
import ToolResultNextStep from "@/components/tools/ToolResultNextStep";
import { useKravProfileSync } from "@/lib/kravProfile";
import DownloadContactOptIn from "@/components/DownloadContactOptIn";
import { EMPTY_DOWNLOAD_CONSENT, downloadConsentBody, downloadConsentError, type DownloadConsent } from "@/lib/downloadConsent";
import { useToolResultSignal } from "@/hooks/useToolResultSignal";
import { markDownloadUrl } from "@/lib/thanksPages";
import { createKravJourney, prefillSourceText } from "@/lib/calcToKrav";
import { useState, useEffect, useRef } from "react";
import { newsAttributionForLead } from "@/utils/newsAttribution";
import { trackFunnelEvent } from "@/utils/trackFunnelEvent";
import { trackBuyerToolEvent, startBuyerToolRun } from "@/utils/trackBuyerToolEvent";
import { useLocation } from "react-router-dom";
import heroKravspecKundservice from "@/assets/hero-kravspec-kundservice.jpg";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import RelatedPages, { requirementsCsRelatedPages } from "@/components/RelatedPages";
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
import { allIndustries } from "@/data/partners";
import { isServicesIndustry } from "@/lib/industryFilters";
import { readServiceKravPrefill } from "@/lib/serviceChainLinks";

const serviceTeamSizes = ["1–5", "6–10", "11–20", "21–50", "51–100", "100+"];
import {
  ArrowLeft, ArrowRight, FileText, Download,
  Users, BarChart3, Zap, Link2, Headphones,
  CheckCircle2, Loader2, Eye, Lock, Phone,
  Wrench, MessageSquare, Settings, ClipboardList, Globe,
} from "lucide-react";

const breadcrumbs = [
  { name: "Hem", url: "https://d365.se" },
  { name: "Kundservice", url: "https://d365.se/d365customerservice" },
  { name: "Kravspecifikation Kundservice", url: "https://d365.se/kravspecifikation-kundservice" },
];

const areaOptions = [
  { id: "case_mgmt", label: "Ärendehantering", icon: ClipboardList },
  { id: "queues_routing", label: "Köer & Routing", icon: Users },
  { id: "knowledge", label: "Kunskapsbas & FAQ", icon: FileText },
  { id: "sla_entitlements", label: "SLA & Serviceavtal", icon: Settings },
  { id: "channels", label: "Kanaler (Chatt, E-post, Telefon)", icon: MessageSquare },
  { id: "contact_center", label: "Contact Center & Telefoni", icon: Phone },
  { id: "copilot_ai", label: "Copilot & AI-assistans", icon: Zap },
  { id: "field_service", label: "Fältservice & Arbetsorder", icon: Wrench },
  { id: "scheduling", label: "Schemaläggning & Resurser", icon: Headphones },
  { id: "analytics_cs", label: "Analys & Rapportering", icon: BarChart3 },
  { id: "self_service", label: "Självbetjäningsportal", icon: Globe },
  { id: "integration_cs", label: "Integrationer", icon: Link2 },
];

const RequirementsSpecCustomerService = () => {
  const { toast } = useToast();
  // Anonym mätning: startad, slutförd och vidare till partnerurval/förfrågan.
  const [kj] = useState(() => createKravJourney("service"));
  const { data: partnersList = [] } = usePartners();
  const location = useLocation();
  const prefilledIndustry = (location.state as { industry?: string } | null)?.industry || new URLSearchParams(location.search).get("bransch") || undefined;
  const isValidPrefill = !!prefilledIndustry && allIndustries.includes(prefilledIndustry);
  // Känd bransch och storlek (från test eller kalkyl) hoppar direkt till funktionsområdena.
  const [step, setStep] = useState(isValidPrefill ? (readServiceKravPrefill(location.search).size ? 3 : 2) : 1);
  const totalSteps = 4;

  useEffect(() => {
    trackFunnelEvent({ event_type: "analysis_start", event_name: "kravspec_customer_service" });
  }, []);

  useEffect(() => {
    if (step === totalSteps) {
      trackFunnelEvent({ event_type: "analysis_complete", event_name: "kravspec_customer_service" });
    }
  }, [step]);


  const [testPrefill] = useState(() => readServiceKravPrefill(typeof window === "undefined" ? "" : window.location.search));
  const fromTest = !!testPrefill.size || testPrefill.areas.length > 0;
  const [industry, setIndustry] = useState<string>(isValidPrefill ? prefilledIndustry! : "");
  const [companySize, setCompanySize] = useState<string>(testPrefill.size ?? "");
  const [selectedAreas, setSelectedAreas] = useState<string[]>(testPrefill.areas);
  useKravProfileSync({ product: "service", industries: allIndustries, sizes: serviceTeamSizes, areaIds: areaOptions.map((o) => o.id), industry, setIndustry, companySize, setCompanySize, areas: selectedAreas, setAreas: setSelectedAreas, step, setStep });
  const goNext = () => { kj.started(); setStep((s) => (s === 1 && fromTest && companySize ? 3 : s + 1)); };

  const buyerRun = useRef<ReturnType<typeof startBuyerToolRun> | null>(null);
  useEffect(() => {
    buyerRun.current = startBuyerToolRun("kravspecifikation", { product_key: "customer_service" });
    return () => buyerRun.current?.cleanup();
  }, []);

  useEffect(() => {
    if (step === totalSteps) {
      buyerRun.current?.markCompleted();
      trackBuyerToolEvent({
        tool: "kravspecifikation",
        status: "slutford",
        product_key: "customer_service",
        industry: industry || null,
        company_size: companySize || null,
      });
    }
  }, [step, totalSteps]);


  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<RequirementsData | null>(null);
  useToolResultSignal({ base: "/kravspecifikation-kundservice", hasResult: step === 4 && !!result, object: "kravspec-kundservice", tool: "kravspec-kundservice", hasStarted: !!industry || step > 1 });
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
      const data = await invokeWithRetry("generate-requirements", { product: "customer_service", industry, companySize, areas: selectedAreas });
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
          source_page: "/kravspecifikation-kundservice",
          source_type: "requirements_spec",
          industry: result.industry,
          company_size: result.companySize,
          selected_product: "Dynamics 365 Customer Service",
          message: `Laddat ner kravspecifikation: Dynamics 365 Customer Service - ${result.industry}`,
        },
      });

      const sugg = pickSuggestedPartners(partnersList, { product: "service", industry: result.industry, companySize: toCompanySizeBucket(companySize), limit: 5 });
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
      markDownloadUrl("kravspec-kundservice");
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
    case_mgmt: "Ärendehantering",
    queues_routing: "Köer & Routing",
    knowledge: "Kunskapsbas & FAQ",
    sla_entitlements: "SLA & Serviceavtal",
    channels: "Kanaler (Chatt, E-post, Telefon)",
    contact_center: "Contact Center & Telefoni",
    copilot_ai: "Copilot & AI-assistans",
    field_service: "Fältservice & Arbetsorder",
    scheduling: "Schemaläggning & Resurser",
    analytics_cs: "Analys & Rapportering",
    self_service: "Självbetjäningsportal",
    integration_cs: "Integrationer",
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
        title="Kravspecifikation för Customer Service | d365.se"
        description="Skräddarsydd kravspec för Customer Service, Contact Center och Field Service – AI-berikad. Låt partners svara på samma behov och krav."
        canonicalPath="/kravspecifikation-kundservice"
      />
      <BreadcrumbSchema items={breadcrumbs} />
      <SoftwareApplicationSchema
        name="Kravspecifikation Customer Service"
        description="Webbaserat verktyg som skapar en kravspecifikation för kundservicesystem och Dynamics 365 Customer Service / Contact Center."
        url="https://d365.se/kravspecifikation-kundservice"
      />
      <Navbar />
      <main className="min-h-screen bg-background pb-12">
        <div className="relative bg-cover bg-center pt-24 lg:pt-32 pb-10 mb-8" style={{ backgroundImage: `url(${heroKravspecKundservice})` }}>
          <div className="absolute inset-0 bg-black/60" />
          <div className="relative container mx-auto max-w-6xl px-4 sm:px-6">
            <div className="inline-flex items-center gap-2 bg-white/20 text-white px-4 py-2 rounded text-sm font-medium mb-4">
              <Headphones className="h-4 w-4" />
              Kravspecifikation – Kundservice
            </div>
            <h1 className="text-3xl md:text-4xl font-bold text-white mb-3">
              Kravspecifikation för Kundservice
            </h1>
            <p className="text-white/80 max-w-2xl">
              Omfattar ärendehantering, Contact Center, kanaler och fältservice.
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
                    <Button onClick={goNext} size="sm" disabled={!canProceed()}>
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

          {fromTest && step !== 4 && (
            <div className="mb-6 rounded-lg border border-primary/30 bg-primary/5 p-4 text-sm text-foreground">
              {prefillSourceText(location.search)}{companySize ? `: ${companySize} medarbetare` : ""}, {selectedAreas.length} funktionsområden förkryssade. Du kan ändra allt.
              {step === 3 && (
                <button type="button" onClick={() => setStep(2)} className="ml-2 font-medium text-primary underline underline-offset-4">Ändra storlek</button>
              )}
            </div>
          )}
          {step === 1 && (
            <div className="space-y-6">
              <h2 className="text-xl font-semibold text-foreground">Välj bransch</h2>
              <p className="text-sm text-muted-foreground">
                Branschen påverkar vilka specialkrav och KPI:er som inkluderas i din kundservicekravspecifikation.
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
              <h2 className="text-xl font-semibold text-foreground">Antal kundservicemedarbetare / användare</h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {serviceTeamSizes.map((size) => (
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
              <h2 className="text-xl font-semibold text-foreground">Vilka funktionsområden är relevanta?</h2>
              <p className="text-sm text-muted-foreground">Välj de områden du vill inkludera i kravspecifikationen.</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {areaOptions
                  .filter((area) => !(isServicesIndustry(industry) && (area.id === "field_service" || area.id === "scheduling")))
                  .map((area) => {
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
                        Kravspecifikation – Kundservice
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
                <ToolResultNextStep onDownloaded={() => setHasDownloaded(true)} tool="krav_service" product="customer-service" className="mb-6" entry={{ label: "Kravspecifikation Customer Service", industry, values: { Storlek: companySize, "Områden": selectedAreas.join(", ") } }} />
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
                scope="customer-service"
                industry={result.industry || industry}
                areas={selectedAreas}
                selected={isvAddons}
                onChange={setIsvAddons}
              />

              <SendUnderlagToPartners
                onSent={() => kj.toPartners("send_underlag")}
                sourcePage="/kravspecifikation-kundservice"
                assessmentType={"kravspec_customer_service"}
                products={["service"]}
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
                sections={[{ key: "kravunderlag", label: "Kravunderlag", lines: [`Kravspecifikation: Dynamics 365 Customer Service`, ...(result.industry || industry ? [`Bransch: ${result.industry || industry}`] : []), ...(companySize ? [`Företagsstorlek: ${companySize}`] : []), `${selectedAreas.length} valda funktionsområden`] }]}
                metadata={{ tool: "RequirementsSpecCustomerService" }}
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
                <Button onClick={goNext} disabled={!canProceed()}>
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
      <RelatedPages heading="Nästa steg i Customer Service-köpresan" pages={requirementsCsRelatedPages} />
      {result && <SuggestedPartnersCTA onAction={kj.toPartners} product="service" industry={result.industry || industry} companySize={toCompanySizeBucket(companySize)} />}
      <Footer />
    </>
  );
};

export default RequirementsSpecCustomerService;
