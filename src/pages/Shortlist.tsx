import { Link } from "react-router-dom";
import PartnerCardHeader from "@/components/partner/PartnerCardHeader";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import FunnelCTA from "@/components/FunnelCTA";
import { useShortlist } from "@/contexts/ShortlistContext";
import { Button } from "@/components/ui/button";
import { ArrowRight, Bookmark, Trash2 } from "lucide-react";
import PageHeroDark from "@/components/PageHeroDark";
import kortlistaSymbol from "@/assets/kortlista-symbol.webp.asset.json";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Checkbox } from "@/components/ui/checkbox";
import { useInquiry } from "@/contexts/InquiryContext";
import { usePartnerCompare } from "@/contexts/PartnerCompareContext";
import { track } from "@/lib/track";
import { trackFunnelEvent } from "@/utils/trackFunnelEvent";
import { usePartners } from "@/hooks/usePartners";
import UnderlagMatchBox from "@/components/underlag/UnderlagMatchBox";
import { setAnswer, useBuyerProfile, hasAnyAnswer } from "@/lib/buyerProfile";
import { deriveCompareFilters, questionsToTakeForward } from "@/lib/underlag";
import { trackUnderlagEvent } from "@/utils/trackUnderlagEvent";
import ProjectSummary from "@/components/inquiry/ProjectSummary";

const Shortlist = () => {
  const { items, remove, clear, count } = useShortlist();
  const { data: partners = [] } = usePartners();
  const profile = useBuyerProfile();
  const [sideBySide, setSideBySide] = useState(false);
  const navigate = useNavigate();
  const inquiry = useInquiry();
  const compare = usePartnerCompare();
  useEffect(() => { trackFunnelEvent({ event_type: "engagement", event_name: "shortlist_viewed", metadata: { count: items.length } }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [picked, setPicked] = useState<string[]>([]);
  useEffect(() => { setPicked((prev) => (prev.length ? prev.filter((s) => items.some((i) => i.slug === s)) : items.slice(0, 3).map((i) => i.slug))); }, [items]);
  const chosen = items.filter((i) => picked.includes(i.slug));
  const togglePick = (slug: string) => setPicked((prev) => prev.includes(slug) ? prev.filter((s) => s !== slug) : prev.length >= 3 ? prev : [...prev, slug]);
  const compareChosen = () => {
    trackFunnelEvent({ event_type: "cta_click", event_name: "partner_comparison_started", metadata: { source: "kortlista", count: chosen.length } });
    compare.clear();
    chosen.forEach((c) => compare.toggle({ slug: c.slug, name: c.name }));
    navigate(`/jamfor-partners/?${new URLSearchParams(Object.fromEntries(chosen.map((c, i) => [["a", "b", "c"][i], c.slug])))}`);
  };
  const contactChosen = () => inquiry.open({ partners: chosen.map((c) => ({ slug: c.slug, name: c.name, verified: c.verified })), type: "kortlista" });
  const filters = deriveCompareFilters(profile);
  // Markeringen "jämfört" sätts av knappen nedan och är inget svar i underlaget.
  const { compared: _compared, ...assessmentAnswers } = (profile.assessment || {}) as Record<string, unknown>;
  const withProfile = hasAnyAnswer({ ...profile, assessment: assessmentAnswers } as typeof profile);
  const openSideBySide = () => {
    setSideBySide(true);
    setAnswer("assessment", "compared", true);
    trackUnderlagEvent("partners_compared", { count });
  };

  return (
    <>
      <SEOHead
        title="Min kortlista – sparade Dynamics 365-partners"
        description="Din personliga kortlista över Dynamics 365-partners. Jämför dina sparade partners, öppna profilerna och gå vidare till dialog när du är redo."
        canonicalPath="/kortlista/"
        noIndex
        breadcrumbs={[
          { name: "Hem", url: "/" },
          { name: "Min kortlista", url: "/kortlista/" },
        ]}
      />
      <Navbar />

      <main className="min-h-screen">
        <PageHeroDark
          eyebrow="Aktiv utvärdering"
          icon={Bookmark}
          symbol={kortlistaSymbol.url}
          title="Min kortlista"
          lead="Här samlas de partners du sparat medan du utforskar sajten. Listan sparas lokalt i din webbläsare – vi kopplar den inte till dig som person."
        />
        <section className="container mx-auto px-4 sm:px-6 max-w-6xl py-10 sm:py-14">
          {count === 0 ? (
            <div className="relative overflow-hidden rounded-2xl border border-border bg-card px-6 py-12 text-center shadow-[0_22px_48px_-28px_hsl(var(--foreground)/0.22)] before:absolute before:inset-x-0 before:top-0 before:h-1 before:bg-accent sm:py-16">
              <span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-[hsl(var(--accent-light))] text-accent">
                <Bookmark className="h-6 w-6" aria-hidden="true" />
              </span>
              <h2 className="mb-2 text-xl font-bold sm:text-2xl">Din kortlista är tom</h2>
              <p className="mx-auto mb-7 max-w-xl text-muted-foreground">
                Spara partners från partnerlistorna, produktsidorna eller branschsidorna så dyker de upp här. Du kan sedan jämföra upp till tre sida vid sida.
              </p>
              <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Button asChild size="lg" className="bg-[hsl(var(--cta-orange))] hover:bg-[hsl(var(--cta-orange-hover))] text-white">
                  <Link to="/jamfor-partners/">
                    Utforska partners
                    <ArrowRight className="ml-1.5 h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link to="/partners-per-bransch/">Se partners per bransch</Link>
                </Button>
              </div>
            </div>
          ) : (
            <>
              <section className="mb-8 rounded-xl border border-border bg-card p-5 shadow-sm sm:p-6">
                <h2 className="font-semibold mb-2">Ert projektunderlag</h2>
                <ProjectSummary profile={profile} />
                <p className="mt-2 text-xs text-muted-foreground">Underlaget delas bara med de partners ni själva godkänner när ni skickar en förfrågan.</p>
              </section>
              <p className="text-sm text-muted-foreground mb-3">Välj upp till tre partners att jämföra eller kontakta.</p>
              <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card shadow-sm">
                {items.map((item) => (
                  <li key={item.slug} className="flex items-center justify-between gap-4 p-4 transition-colors hover:bg-muted/40 sm:px-6">
                    <Checkbox checked={picked.includes(item.slug)} onCheckedChange={() => togglePick(item.slug)} aria-label={`Välj ${item.name}`} disabled={!picked.includes(item.slug) && picked.length >= 3} />
                    <div className="min-w-0 flex-1">
                      <PartnerCardHeader partner={partners.find(p => p.slug === item.slug) || { name: item.name }} to={item.url} verified={item.verified} compact className="py-2" />
                      {!item.verified && <p className="text-xs text-muted-foreground">Grundprofil</p>}
                    </div>
                    <button
                      type="button"
                      onClick={() => { remove(item.slug); track("shortlist_remove", null, item.slug); }}
                      aria-label={`Ta bort ${item.name} från kortlistan`}
                      className="text-muted-foreground hover:text-destructive shrink-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>

              {count >= 2 && !sideBySide && (
                <Button variant="outline" className="mt-6" onClick={openSideBySide}>
                  Jämför sida vid sida mot ert underlag
                </Button>
              )}
              {sideBySide && (
                <div className="mt-6">
                  {!withProfile && (
                    <p className="text-sm text-muted-foreground mb-3">
                      Ni har inget underlag ännu. <Link to="/underlag/" className="text-primary underline">Fyll i ert underlag</Link> för att se hur partnerna matchar.
                    </p>
                  )}
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {items.map((item) => {
                      const partner = partners.find((p) => p.slug === item.slug);
                      return (
                        <div key={item.slug} className="rounded-lg border border-border bg-card p-4 space-y-3 min-w-0">
                          <PartnerCardHeader partner={partner || { name: item.name }} to={item.url} verified={item.verified} compact className="-mx-4 -mt-4 w-auto border-b border-border p-4" />
                          {partner ? (
                            <UnderlagMatchBox partner={partner as any} filters={filters} />
                          ) : (
                            <p className="text-xs text-muted-foreground">Grundprofil. Uppgifterna kommer från publika sajter och bör kontrolleras.</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  {questionsToTakeForward(profile).length > 0 && (
                    <div className="mt-6 rounded-lg border border-border p-4">
                      <h2 className="font-semibold mb-2">Frågor inför partnerdialogen</h2>
                      <ul className="list-disc pl-5 text-sm space-y-1">
                        {questionsToTakeForward(profile).map((q) => <li key={q}>{q}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Button onClick={contactChosen} disabled={!chosen.length}>
                  Kontakta valda partners
                  <ArrowRight className="ml-1.5 h-4 w-4" />
                </Button>
                <Button variant="outline" onClick={compareChosen} disabled={chosen.length < 1}>Jämför</Button>
                <Button asChild variant="outline">
                  <Link to="/valjdynamics365partner/">Hitta rätt partner</Link>
                </Button>
                <button
                  type="button"
                  onClick={clear}
                  className="text-sm text-muted-foreground hover:text-foreground underline underline-offset-4"
                >
                  Töm kortlistan
                </button>
              </div>
            </>
          )}
        </section>

        <FunnelCTA stage="evaluation" source="/kortlista/" />
      </main>

      <Footer />
    </>
  );
};

export default Shortlist;
