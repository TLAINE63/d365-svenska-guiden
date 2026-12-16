import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Bot, Brain, Calculator, Newspaper, Sparkles, Users } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import EditorialSource from "@/components/EditorialSource";
import HeroSymbol from "@/components/HeroSymbol";
import { BreadcrumbSchema, WebPageSchema } from "@/components/StructuredData";
import { Card, CardContent } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { BLOG_ARTICLES } from "@/data/blogArticles";
import { AGENTS_ARTICLES } from "@/data/agentsArticles";
import aiSymbol from "@/assets/ai-oversikt-symbol.webp.asset.json";

/** Samlande ingång till befintligt AI-innehåll. Inga egna artiklar, bara länkar till publicerat innehåll. */
const AI_RE = /\b(ai|copilot|agent|agenter|ignite|build)\b/i;
const FEATURED_RE = /ignite|flyttar in i copilot/i;

type Item = { title: string; summary: string; to: string; date: string };
type HubLink = { to: string; label: string };
type HubSection = {
  id: string;
  icon: typeof Brain;
  title: string;
  text: string;
  primary: HubLink;
  links?: HubLink[];
};

const staticArticles: Item[] = BLOG_ARTICLES
  .filter((a) => AI_RE.test(`${a.slug.replace(/-/g, " ")} ${a.title} ${(a.tags || []).join(" ")}`))
  .map((a) => ({ title: a.title, summary: a.summary, to: `/artiklar/${a.slug}/`, date: a.publishedAt }));

function useEditorAiArticles() {
  return useQuery({
    queryKey: ["ai-hub-editor-articles"],
    staleTime: 5 * 60 * 1000,
    queryFn: async (): Promise<Item[]> => {
      const { data, error } = await supabase
        .from("knowledge_articles")
        .select("slug,title,description,tags,published_at")
        .eq("is_published", true)
        .eq("content_type", "artikel")
        .not("body_html", "is", null)
        .order("published_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data || [])
        .filter((r) => AI_RE.test(`${r.slug?.replace(/-/g, " ")} ${r.title} ${(r.tags || []).join(" ")}`))
        .map((r) => ({ title: r.title, summary: r.description || "", to: `/artiklar/${r.slug}/`, date: r.published_at || "" }));
    },
  });
}

const SECTIONS: HubSection[] = [
  {
    id: "forsta",
    icon: Brain,
    title: "Förstå AI och agenter",
    text: "Skillnaden mellan Copilot och agenter, vad som krävs av data och processer och hur ni kan börja i liten skala.",
    primary: { to: "/aioversikt/", label: "Utforska AI-översikten" },
    links: [
      { to: "/copilot/", label: "Copilot i Dynamics\u00A0365" },
      { to: "/agents/", label: "Agenter i Dynamics\u00A0365" },
    ],
  },
  {
    id: "exempel",
    icon: Bot,
    title: "Se konkreta exempel",
    text: "Källgranskade exempel på hur AI kan hjälpa er att hitta, förstå, analysera, skapa och automatisera arbete.",
    primary: { to: "/ai/exempel/", label: "Öppna AI-exempelbiblioteket" },
    links: AGENTS_ARTICLES.slice(0, 2).map((a) => ({
      to: `/kunskapscenter/${a.productSlug}/${a.slug}/`,
      label: a.title,
    })),
  },
  {
    id: "mognad",
    icon: Sparkles,
    title: "Bedöm er AI-mognad",
    text: "Gå igenom data, processer, ansvar och arbetssätt innan ni bestämmer vilken AI-satsning som är rimlig.",
    primary: { to: "/ai-readiness/", label: "Gör AI-mognadsanalysen" },
  },
  {
    id: "kostnad",
    icon: Calculator,
    title: "Räkna på kostnad och nytta",
    text: "Uppskatta den löpande kostnaden för färdigbyggda agenter med Microsofts publicerade förbrukningsintervall.",
    primary: { to: "/kostnad/#agentkostnad", label: "Beräkna löpande agentkostnad" },
    links: [
      { to: "/kostnad/", label: "Licenser, införande och förvaltning" },
      { to: "/verksamhetsvardering/", label: "Affärsnytta och ROI" },
    ],
  },
  {
    id: "kompetens",
    icon: Users,
    title: "Hitta relevant AI-kompetens",
    text: "Jämför partners med dokumenterad erfarenhet av Copilot och AI-agenter, eller precisera behovet i partnerväljaren.",
    primary: { to: "/dynamics-365-ai-copilot-partners-sverige/", label: "Jämför AI- och Copilot-partners" },
    links: [
      { to: "/valjdynamics365partner/#hitta-partners", label: "Filtrera partners efter AI-kompetens" },
      { to: "/kompetens/", label: "Utforska Dynamics\u00A0365-kompetens" },
    ],
  },
];

const PRODUCT_LINKS: (HubLink & { text: string })[] = [
  { to: "/businesscentral/", label: "Business\u00A0Central", text: "AI i ekonomi och affärssystem" },
  { to: "/finance-supply-chain/", label: "Finance & Supply Chain", text: "AI i ekonomi, inköp och logistik" },
  { to: "/d365sales/", label: "Sales", text: "AI i sälj och kundrelationer" },
  { to: "/d365marketing/", label: "Customer Insights", text: "AI i marknad och kundresor" },
  { to: "/d365customerservice/", label: "Customer Service", text: "AI i service och ärenden" },
];

const AiHub = () => {
  const { data: editorItems = [] } = useEditorAiArticles();
  const seen = new Set<string>();
  const all = [...editorItems, ...staticArticles]
    .filter((i) => (seen.has(i.to) ? false : (seen.add(i.to), true)))
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  const featured = all.find((i) => FEATURED_RE.test(`${i.title} ${i.to}`)) ?? all[0] ?? null;
  const rest = all.filter((i) => i !== featured).slice(0, 6);

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        webPageSchema={false}
        title="AI och agenter i Dynamics 365: guider och verktyg"
        description="Samlad ingång till AI, Copilot och agenter i Dynamics 365: exempel, AI-mognadsanalys, agentkostnader och partners med AI-kompetens."
        canonicalPath="/ai/"
        ogImage="/og-copilot.png"
        ogImageAlt="AI och agenter i Dynamics 365"
        dateModified="2026-12-16"
      />
      <WebPageSchema
        name="AI och agenter i Dynamics 365"
        description="Samlad ingång till AI, Copilot och agenter i Dynamics 365."
        url="https://d365.se/ai/"
      />
      <BreadcrumbSchema items={[{ name: "Hem", url: "https://d365.se" }, { name: "AI & Agenter", url: "https://d365.se/ai/" }]} />
      <Navbar />

      <main>
        <section className="nav-offset relative overflow-hidden border-b border-[hsl(var(--line-dark))] bg-[hsl(var(--hero-dark))]">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,hsl(var(--primary)/0.15),transparent_60%)]" />
          <HeroSymbol src={aiSymbol.url} />
          <div className="container relative mx-auto max-w-6xl px-4 pb-12 pt-8 sm:px-6 sm:pb-16 sm:pt-10">
            <div className="max-w-4xl xl:max-w-[52rem]">
              <p className="mb-5 inline-flex items-center gap-2 rounded border border-white/20 bg-white/10 px-3 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-white">
                <Sparkles className="h-3 w-3" aria-hidden /> AI, Copilot och agenter
              </p>
              <h1 className="mb-5 text-[28px] font-bold leading-[1.15] tracking-tight text-white sm:text-[36px] md:text-[42px]">
                Vad vill ni veta om AI och agenter i Dynamics&nbsp;365?
              </h1>
              <p className="mb-8 max-w-3xl text-[15px] leading-relaxed text-white/80 sm:text-lg">
                En samlad startpunkt för att förstå tekniken, se hur den används, bedöma era förutsättningar, räkna på kostnaden och hitta relevant kompetens.
              </p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link
                  to="/ai/exempel/"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded bg-[hsl(var(--cta-orange))] px-7 text-[15px] font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-[hsl(var(--cta-orange-hover))]"
                >
                  Se konkreta AI-exempel <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
                <Link
                  to="/kostnad/#agentkostnad"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded border border-white/30 bg-white/5 px-7 text-[15px] font-semibold text-white transition-all hover:bg-white/15"
                >
                  <Calculator className="h-4 w-4" aria-hidden /> Beräkna agentkostnad
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section id="valj-vag" aria-labelledby="valj-vag-heading" className="scroll-mt-28 border-b border-border bg-background py-12 sm:py-16">
          <div className="container mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-8 max-w-3xl">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-accent">Välj ert nästa steg</p>
              <h2 id="valj-vag-heading" className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Börja med det ni behöver svara på just nu
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                Ni behöver inte följa en bestämd ordning. Varje väg leder till befintliga guider och verktyg på d365.se.
              </p>
            </div>
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {SECTIONS.map((section) => (
                <Card key={section.id} id={section.id} className="h-full scroll-mt-28 border-border bg-card transition-all hover:-translate-y-1 hover:border-primary/40">
                  <CardContent className="flex h-full flex-col p-6">
                    <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-accent/10 text-accent">
                      <section.icon className="h-5 w-5" aria-hidden />
                    </div>
                    <h3 className="mb-2 text-xl font-bold text-foreground">{section.title}</h3>
                    <p className="mb-5 text-sm leading-relaxed text-muted-foreground">{section.text}</p>
                    {section.links && (
                      <ul className="mb-5 space-y-2 border-t border-border pt-4">
                        {section.links.map((link) => (
                          <li key={link.to}>
                            <Link to={link.to} className="inline-flex items-start gap-1.5 text-sm font-medium text-foreground underline-offset-4 hover:text-primary hover:underline">
                              <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden /> {link.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                    <Link to={section.primary.to} className="mt-auto inline-flex items-center gap-2 border-t border-border pt-4 text-sm font-bold text-primary underline-offset-4 hover:underline">
                      {section.primary.label} <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="ai-produkter-heading" className="border-b border-border bg-secondary/30 py-10 sm:py-12">
          <div className="container mx-auto max-w-6xl px-4 sm:px-6">
            <h2 id="ai-produkter-heading" className="text-2xl font-bold text-foreground">AI i respektive Dynamics&nbsp;365-produkt</h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
              Läs om funktioner, agenter och kostnader utifrån det produktområde ni utvärderar eller redan använder.
            </p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {PRODUCT_LINKS.map((link) => (
                <Link key={link.to} to={link.to} className="group rounded-lg border border-border bg-card p-4 transition-colors hover:border-primary/40">
                  <h3 className="text-base font-bold text-foreground group-hover:text-primary">{link.label}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{link.text}</p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary">Läs mer <ArrowRight className="h-3 w-3" aria-hidden /></span>
                </Link>
              ))}
            </div>
            <Link to="/crm/#copilot-crm-underlag" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary underline-offset-4 hover:underline">
              Behöver vi fortfarande CRM när Copilot kan göra jobbet? <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </section>

        <section id="aktuellt" aria-labelledby="ai-aktuellt-heading" className="bg-background py-12 sm:py-16">
          <div className="container mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 id="ai-aktuellt-heading" className="flex items-center gap-2 text-2xl font-bold text-foreground">
                  <Newspaper className="h-6 w-6 text-accent" aria-hidden /> Aktuellt och redaktionella artiklar
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">d365.se:s analyser och fördjupningar om AI, Copilot och agenter.</p>
              </div>
              <Link to="/kunskapscenter/" className="inline-flex items-center gap-1 text-sm font-semibold text-primary underline-offset-4 hover:underline">
                Hela Kunskapscentret <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
            {featured && (
              <Link to={featured.to} className="group mb-6 block">
                <Card className="border-primary/40 bg-card transition-transform group-hover:-translate-y-1">
                  <CardContent className="p-6 sm:p-8">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-primary">Utvald artikel</p>
                    <h3 className="mb-2 text-xl font-bold text-foreground sm:text-2xl">{featured.title}</h3>
                    {featured.summary && <p className="mb-3 max-w-4xl leading-relaxed text-muted-foreground">{featured.summary}</p>}
                    <span className="inline-flex items-center gap-1 text-sm font-semibold text-primary">Läs vår analys <ArrowRight className="h-4 w-4" aria-hidden /></span>
                  </CardContent>
                </Card>
              </Link>
            )}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((item) => (
                <Link key={item.to} to={item.to} className="group">
                  <Card className="h-full transition-transform group-hover:-translate-y-1">
                    <CardContent className="p-5">
                      {item.date && <p className="mb-1 text-xs text-muted-foreground"><time dateTime={item.date}>{item.date.slice(0, 10)}</time></p>}
                      <h3 className="mb-2 font-semibold text-foreground">{item.title}</h3>
                      <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">{item.summary}</p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>
      <EditorialSource sourceType="Köpguide" updatedAt="2026-12-16" />
      <Footer />
    </div>
  );
};

export default AiHub;
