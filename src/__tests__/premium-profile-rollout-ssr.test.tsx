import { describe, it, expect } from "vitest";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HelmetProvider } from "react-helmet-async";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ShortlistProvider } from "@/contexts/ShortlistContext";
import PremiumProfile from "@/components/partner/PremiumProfile";
import { getAvailableTabs } from "@/components/partner/PartnerProductTabs";
import { PILOT_PROFILES, productionBrandTheme } from "@/data/premiumProfileRollout";
import partnerDataJson from "@/data/partnerData.json";

/** Publicerade profiler förrenderas. Den nya profilen måste därför gå att rendera på servern innan en partner aktiveras. */
function ssr(slug: string, active: string[]): string {
  const partner = (partnerDataJson as any[]).find((p) => p.slug === slug);
  const theme = productionBrandTheme(slug, active);
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, enabled: false } } });
  return renderToString(
    <HelmetProvider><QueryClientProvider client={qc}><TooltipProvider><ShortlistProvider><StaticRouter location={`/partner/${slug}/`}>
      <PremiumProfile partner={partner} tab={getAvailableTabs(partner)[0]} onSelectTab={() => {}} onContact={() => {}} brandTheme={theme} brandVariant={theme ? "kompakt" : undefined} />
    </StaticRouter></ShortlistProvider></TooltipProvider></QueryClientProvider></HelmetProvider>,
  );
}

describe("Premiumprofil 2027, produktionspilot", () => {
  for (const slug of PILOT_PROFILES) {
    it(`${slug}: aktiverad profil förrenderas med en h1, verifiering och nästa steg`, () => {
      const html = ssr(slug, [...PILOT_PROFILES]);
      expect(html.match(/<h1/g)).toHaveLength(1);
      expect(html).toContain("Verifierad partner");
      expect(html).toContain('id="vidare"');
      expect(html).toContain("Passar ");
    });
    it(`${slug}: utan aktivering visas föregående profilversion`, () => {
      const html = ssr(slug, []);
      expect(html).toContain("Passar partnern vårt företag?");
    });
  }
});

describe("Premiumprofil 2027, aktiverade profiler", () => {
  it("alla 23 aktiverade profiler har den nya designen, och de 13 i slutfasen bara med allmänna frågor", async () => {
    const { ACTIVE_PROFILES, NEXT_PROFILES, FINAL_PROFILES } = await import("@/data/premiumProfileRollout");
    expect(ACTIVE_PROFILES).toHaveLength(23);
    for (const slug of ["caridea-it", "cepheo", "cegeka"]) { expect(ssr(slug, [slug]).match(/<h1/g)).toHaveLength(1); expect(productionBrandTheme(slug)?.compact?.questions).toBeUndefined(); }
    expect(productionBrandTheme("be-terna")).toBeUndefined();
    for (const slug of FINAL_PROFILES) { expect(productionBrandTheme(slug)?.compact).toBeDefined(); expect(productionBrandTheme(slug)?.compact?.questions).toBeUndefined(); }
    // Etapp 2: Thomas egna frågor är godkända 2026-12-07 och visas.
    for (const slug of NEXT_PROFILES) expect(productionBrandTheme(slug)?.compact?.questions).toHaveLength(2);
    expect(productionBrandTheme("columbus")?.compact?.questions?.[0]).toBe("Hur samordnas det svenska leveransteamet med den internationella organisationen?");
  });
  for (const slug of ["b3-elevate", "adbriq", "columbus", "vivicta"]) it(`${slug}: förrenderas med en h1 och verifiering`, () => {
    const html = ssr(slug, [slug]);
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain("Verifierad partner");
    expect(html).toContain("d365.se:s frågor att ställa inför beslutet");
  });
  it("Thomas godkända frågor visas för pilotprofilerna", () => {
    expect(productionBrandTheme("4ps-sweden")?.compact?.questions?.[0]).toBe("Hur stor del av era branschspecifika verksamhetsprocesser täcks av 4PS Construct utan kundunika anpassningar?");
    expect(productionBrandTheme("bisqo")?.compact?.questions?.[1]).toBe("Hur hanteras behov utanför standardlösningen, och hur påverkar det projektets omfattning, kostnad och tidsplan?");
    expect(productionBrandTheme("fellowmind")?.compact?.questions).toHaveLength(2);
  });
  it("Cegekas nya profil förrenderas utan att dess registrerade produkter eller verifiering ändras", () => {
    const html = ssr("cegeka", ["cegeka"]);
    expect(html).toContain('data-brand-hero="kompakt"');
    expect(html).toContain("Verifierad partner");
    expect(html).toContain("Illustrationsbild");
    expect(html).toContain("Life Science / Medtech");
    expect(html).toContain("Project Operations");
    expect(html).toContain("inte bekräftade av partnern");
    expect(html).toContain('id="vidare"');
    expect(ssr("cegeka", [])).not.toContain('data-brand-hero="kompakt"');
  });
});
