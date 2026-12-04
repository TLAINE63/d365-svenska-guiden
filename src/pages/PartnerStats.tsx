import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Globe, Users, Eye, Info, TrendingUp, Award, ClipboardCheck, FileText, Building2, Search, BarChart3 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import MarketInterestCharts from "@/components/partner/MarketInterestCharts";
import BuyerStageShares from "@/components/partner/BuyerStageShares";

interface Section { id: string; title: string; body: string; }
interface Config {
  showUniqueVisitors: boolean;
  showPageViews: boolean;
  showTopPages: boolean;
  showRangeTabs: boolean;
  showSalesSummary: boolean;
  sections: Section[];
}
interface Window { pageViews: number; uniqueVisitors: number; }
interface Page { path: string; views: number; uniqueVisitors: number; }
interface SalesSummary {
  totalVisitors: number;
  totalPageViews: number;
  valjPartner: number;
  analysisTotal: number;
  komIgang: number;
  partnerProfileVisits: number;
  partnerComparisons: number;
  identifiedCompanies: number | null;
  googleSearchImpressions: number | null;
  partnerExposures: number | null;
  buyerToolSessions: number;
  avgTimeOnPage: number;
}
interface Data {
  totals: { d7: Window; d30: Window; d90: Window };
  topPages: { d7: Page[]; d30: Page[]; d90: Page[] };
  salesSummary?: SalesSummary;
  config: Config;
}

const DEFAULT_CONFIG: Config = {
  showUniqueVisitors: true,
  showPageViews: true,
  showTopPages: true,
  showRangeTabs: true,
  showSalesSummary: true,
  sections: [],
};

export default function PartnerStats() {
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [range, setRange] = useState<"d7" | "d30" | "d90">("d30");

  const [codeInput, setCodeInput] = useState("");
  const [needsCode, setNeedsCode] = useState(false);

  const load = async (accessCode: string, adminToken: string) => {
    setLoading(true);
    setError(null);
    const { data: res, error: err } = await supabase.functions.invoke("partner-public-stats", {
      body: accessCode ? { accessCode } : { token: adminToken },
    });
    if (err || !res || res.error) {
      setError("Statistiken kunde inte hämtas just nu. Försök igen om en stund.");
      setLoading(false);
      return;
    }
    setNeedsCode(false);
    setData(res);
    setLoading(false);
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const accessCode = new URLSearchParams(window.location.search).get("kod") || "";
    const adminToken = window.sessionStorage.getItem("admin_token") || "";
    load(accessCode, adminToken);
  }, []);

  const submitCode = (e: React.FormEvent) => {
    e.preventDefault();
    const code = codeInput.trim();
    if (!code) return;
    const url = new URL(window.location.href);
    url.searchParams.set("kod", code);
    window.history.replaceState(null, "", url.toString());
    load(code, "");
  };

  const config = data?.config || DEFAULT_CONFIG;
  const totals = data?.totals?.[range];
  const pages = (data?.topPages?.[range] || []).filter((p) => p.views > 0);

  return (
    <>
      <SEOHead
        title="Partnerstatistik"
        description="Sajtstatistik för d365.se – endast för partners."
        canonicalPath="/partnerstatistik"
        noIndex
      />
      <Navbar />
      <main className="min-h-screen bg-background pt-24 lg:pt-28 pb-12">
        <div className="container max-w-5xl mx-auto px-4 space-y-6">
          <header className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight">Partnerstatistik – d365.se</h1>
            <p className="text-muted-foreground">
              Övergripande trafikstatistik för d365.se. Sidan visar sajtens
              totala räckvidd och efterfrågan.
            </p>
          </header>

          <Card className="border-primary/20 bg-primary/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Info className="w-5 h-5" />
                Om datan
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground space-y-1">
              <p>Statistiken baseras på besök loggade i d365.se:s besöksmätning.</p>
              <p>Botar filtreras bort. Alla övriga besök räknas.</p>
              <p>Identifierade företag kommer från Snitcher och gäller endast besök på d365.se. Identifiering kräver samtycke och är inte bekräftad köpavsikt.</p>
              <p>Google-visningar är exponeringar i sökresultat, inte besök på sajten. Partnerexponeringar räknas per visad partner, så samma besök kan ge flera exponeringar.</p>
            </CardContent>
          </Card>

          {config.showSalesSummary && data?.salesSummary && (() => {
            const s = data.salesSummary;
            const avgMin = Math.floor(s.avgTimeOnPage / 60);
            const avgRest = s.avgTimeOnPage % 60;
            const avgStr = avgMin > 0 ? `${avgMin}m ${avgRest}s` : `${avgRest}s`;
            const formatMetric = (value: number | null | undefined) => value == null ? "Ej tillgängligt" : value.toLocaleString("sv-SE");
            const boxes = [
              { icon: Users, label: "Besökssessioner", value: s.totalVisitors.toLocaleString("sv-SE"), hint: "återbesök kan ge flera sessioner" },
              { icon: TrendingUp, label: "Sidvisningar", value: s.totalPageViews.toLocaleString("sv-SE"), hint: " " },
              { icon: Award, label: "Välj partner", value: s.valjPartner.toLocaleString("sv-SE"), hint: "besök på /valjdynamics365partner" },
              { icon: ClipboardCheck, label: "Interaktiva köparverktyg", value: formatMetric(s.buyerToolSessions), hint: "sessioner i guider, analyser, kalkyler och jämförelser; varje session räknas en gång" },
              { icon: Building2, label: "Partnerprofiler", value: s.partnerProfileVisits.toLocaleString("sv-SE"), hint: "besök på partnerprofil" },
              { icon: Building2, label: "Identifierade företag", value: formatMetric(s.identifiedCompanies), hint: "unika företag via Snitcher på d365.se" },
              { icon: Search, label: "Visningar i Google Sök", value: formatMetric(s.googleSearchImpressions), hint: "sökexponeringar enligt Search Console" },
              { icon: Eye, label: "Partnerexponeringar", value: formatMetric(s.partnerExposures), hint: "registrerade partnervisningar i filter och jämförelser" },
              { icon: BarChart3, label: "Snitt-tid på sida", value: avgStr, hint: "engagemang" },
            ];
            return (
              <Card className="border-primary/40 bg-gradient-to-br from-primary/5 via-background to-background">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <FileText className="w-5 h-5 text-primary" />
                    Besökarstatistik – senaste 90 dagar
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">
                    Sammanställning av registrerad räckvidd och engagemang. Partners egna besök ingår. Verktygsbesök är inte samma sak som slutförda analyser.
                  </p>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                    {boxes.map((b, i) => {
                      const Icon = b.icon;
                      return (
                        <div key={i} className="rounded-lg border bg-card p-3  transition-shadow">
                          <div className="flex items-center gap-2 text-primary mb-1">
                            <Icon className="w-4 h-4" />
                            <span className="text-xs font-medium text-muted-foreground">{b.label}</span>
                          </div>
                          <p className="text-2xl font-bold leading-tight">{b.value}</p>
                          <p className="text-[11px] text-muted-foreground mt-1">{b.hint}</p>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            );
          })()}

          {data && (
            <section className="space-y-3">
              <h2 className="text-xl font-semibold">Vad intresserar köparna? Senaste 90 dagarna</h2>
              <BuyerStageShares />
              <MarketInterestCharts />
            </section>
          )}

          {loading && <p className="text-sm text-muted-foreground">Laddar statistik…</p>}
          {false && needsCode && !loading && (
            <Card>
              <CardContent className="pt-6">
                <form onSubmit={submitCode} className="flex flex-col sm:flex-row gap-3 sm:items-end">
                  <div className="flex-1 space-y-1">
                    <label htmlFor="partner-stats-code" className="text-sm font-medium">Åtkomstkod</label>
                    <input id="partner-stats-code" value={codeInput} onChange={(e) => setCodeInput(e.target.value)} autoComplete="off" className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" placeholder="Ange koden du fått från d365.se" />
                  </div>
                  <button type="submit" className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Visa statistik</button>
                </form>
              </CardContent>
            </Card>
          )}
          {error && <p className="text-sm text-destructive">{error}</p>}

          {/* Admin-redigerbara fritextsektioner */}
          {config.sections?.map((s) => (
            <Card key={s.id}>
              <CardHeader>
                <CardTitle className="text-base">{s.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-sm whitespace-pre-wrap">{s.body}</div>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
      <Footer />
    </>
  );
}
