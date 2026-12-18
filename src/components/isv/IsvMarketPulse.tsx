import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { mapMarketPulse, type MarketPulse } from "@/lib/marketPulse";
import { offerInterestShares } from "@/lib/isvOffer";
import { withNbsp } from "@/lib/marketInterestLabels";
import type { InterestRow } from "@/data/marketInterest";

// Verified public RPC response, 2026-12-18. Dated fallback for initial HTML and failed reads.
export const ISV_MARKET_SNAPSHOT = {
  pulse: mapMarketPulse({ companies: 278, page_views: 7274, unique_visitors: 1312, profile_views: 508, search_impressions: 103650, size_small: 124, size_mid: 78, size_large: 65, period_start: "2026-09-19", period_end: "2026-12-18", industries: ["Information Technology and Services", "Computer Software", "Marketing and Advertising", "Higher Education", "Financial Services", "Construction", "Government Administration", "Management Consulting"] })!,
  products: [
    { label: "Tilläggslösningar (ISV)", count: 600 },
    { label: "Business Central", count: 322 },
    { label: "CRM", count: 305 },
    { label: "Copilot och AI", count: 187 },
    { label: "Finance & Supply Chain", count: 134 },
    { label: "Övriga Dynamics 365-appar", count: 25 },
  ],
};

export function parseIsvMarketData(pulseRaw: unknown, interestRaw: unknown) {
  const pulse = mapMarketPulse(pulseRaw);
  const products = (interestRaw as { products?: unknown } | null)?.products;
  if (!pulse || !Array.isArray(products) || !products.every((r) => r && typeof r.label === "string" && Number.isFinite(r.count) && r.count >= 0)) {
    throw new Error("Marknadsstatistiken kunde inte hämtas.");
  }
  return { pulse, products: products as InterestRow[] };
}

export function useIsvMarketPulse() {
  return useQuery({
    queryKey: ["isv-program-market-pulse"],
    queryFn: async () => {
      const [pulse, interest] = await Promise.all([
        supabase.rpc("public_market_pulse"),
        supabase.rpc("public_market_interest"),
      ]);
      if (pulse.error || interest.error) throw new Error("Marknadsstatistiken kunde inte hämtas.");
      return parseIsvMarketData(pulse.data, interest.data);
    },
    placeholderData: ISV_MARKET_SNAPSHOT,
    staleTime: 60_000,
    retry: 1,
    refetchOnWindowFocus: false,
  });
}

const fmt = (n: number) => n.toLocaleString("sv-SE").replace(/\s/g, "\u00a0");
type MarketData = { pulse: MarketPulse; products: InterestRow[] };

export function IsvMarketPulseSummary({ data, solutionCount, vendorCount, live }: { data: MarketData; solutionCount: number; vendorCount: number; live: boolean }) {
  const addonViews = data.products.find((r) => r.label === "Tilläggslösningar (ISV)")?.count ?? 0;
  const stats = [
    { value: addonViews, label: "sidvisningar inom tilläggslösningar", detail: "Senaste 90 dagarna" },
    { value: data.pulse.companies, label: "identifierade företag", detail: "På hela d365.se, senaste 90 dagarna" },
    { value: data.pulse.searchImpressions, label: "visningar i sökresultat", detail: "Hela sajten, senaste 90 dagarna" },
    { value: solutionCount, label: "tilläggslösningar i katalogen", detail: `${fmt(vendorCount)} leverantörer representerade i dag` },
  ];
  return (
    <div className="mt-7 border-t border-border pt-5" data-isv-market-summary>
      <p className="mb-3 text-sm font-semibold">Tilläggslösningar väcker intresse på d365.se</p>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => <div key={s.label} className="rounded-xl border border-border bg-card p-4 shadow-sm"><dt className="text-sm text-muted-foreground">{s.label}</dt><dd className="my-2 text-3xl font-bold tabular-nums text-primary">{fmt(s.value)}</dd><p className="text-xs text-muted-foreground">{s.detail}</p></div>)}
      </dl>
      <p className="mt-3 text-xs text-muted-foreground">{live ? "Aktuell marknadspuls" : "Kontrollerat underlag"}: {data.pulse.periodStart} till {data.pulse.periodEnd}. Sidvisningar visar intresse, inte bekräftade köpbehov. <a href="#marknadspuls" className="font-semibold underline underline-offset-2">Se underlag och definitioner</a></p>
    </div>
  );
}

export default function IsvMarketPulse({ data, failed }: { data: MarketData; failed: boolean }) {
  const shares = offerInterestShares(data.products);
  return (
    <section id="marknadspuls" className="scroll-mt-64 border-b border-border py-10 md:py-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-accent">Marknadspuls för ISV</p>
        <h2 className="mb-3 text-2xl font-bold md:text-3xl">Er lösning kan bli en del av nästa utvärdering</h2>
        <p className="max-w-3xl text-muted-foreground">Besökare läser redan om tilläggslösningar på d365.se. Med ISV Presence kan ni förklara vilka behov er produkt löser och ge kunder och partners en tydlig väg till er.</p>
        <p className="mt-4 text-sm font-semibold">Mätperiod: {data.pulse.periodStart} till {data.pulse.periodEnd} (90 dagar)</p>
        {failed && <p role="status" className="mt-2 text-sm text-muted-foreground">Aktuella siffror kunde inte hämtas. Det daterade, senast kontrollerade underlaget visas.</p>}
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
            <h3 className="text-lg font-semibold">Intresse per produktområde</h3>
            <p className="mt-1 text-xs text-muted-foreground">Andel av sidvisningarna som kan kopplas till ett produktområde</p>
            <ul className="mt-5 space-y-4">
              {shares.map((r) => <li key={r.label}><div className="mb-1 flex justify-between gap-3 text-sm"><span>{withNbsp(r.label)}</span><span className="shrink-0 font-semibold tabular-nums">{r.share}{"\u00a0"}%</span></div><div className="h-2 rounded-full bg-muted" aria-hidden="true"><div className="h-2 rounded-full bg-accent" style={{ width: `${r.share}%` }} /></div></li>)}
            </ul>
            <p className="mt-5 text-xs text-muted-foreground">Tilläggssidorna lanserades i november 2026. Området omfattar tilläggskatalogen och ISV-sidor. Siffrorna visar sidläsning, inte marknadsandelar eller kvalificerade förfrågningar.</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
            <h3 className="text-lg font-semibold">Identifierade företag, storlek och branscher</h3>
            <p className="mt-1 text-xs text-muted-foreground">Sajtens hela identifierade företagspublik, inte enbart tilläggssidor</p>
            <dl className="mt-5 divide-y divide-border">
              {data.pulse.sizes.map((r) => <div key={r.label} className="flex justify-between gap-3 py-3 text-sm"><dt>{r.label}</dt><dd className="font-semibold tabular-nums">{fmt(r.count)}</dd></div>)}
            </dl>
            <p className="mt-3 text-xs text-muted-foreground">Storleksuppgift finns inte för alla identifierade företag.</p>
            <h4 className="mt-5 text-sm font-semibold">Exempel på representerade branscher</h4>
            <ul className="mt-3 flex flex-wrap gap-2">{data.pulse.industries.map((industry) => <li key={industry} className="rounded-full bg-secondary px-3 py-1 text-sm">{industry}</li>)}</ul>
            <p className="mt-3 text-xs text-muted-foreground">Branschexempel, inte en fullständig branschfördelning. Små grupper visas inte.</p>
          </div>
        </div>
        <details className="mt-5 rounded-xl border border-border bg-card text-sm">
          <summary className="cursor-pointer px-5 py-4 font-semibold">Källor och så räknar vi</summary>
          <ul className="list-disc space-y-2 px-5 pb-5 pl-10 text-muted-foreground">
            <li>Sidvisningar och produktområden kommer från d365.se:s öppna marknadspuls. En sidvisning är inte ett unikt företag, ett köpbeslut eller en förfrågan.</li>
            <li>Identifierade företag och storleksuppgifter kommer från Snitchers företagsidentifiering. De flesta besök kan inte kopplas till ett företag. Företagsnamn lämnas inte ut.</li>
            <li>Sökvisningar kommer från sajtens lagrade sökprestanda. En visning i sökresultat är inte ett klick eller ett besök.</li>
            <li>Katalogantal räknas från samma publicerade produkter som i tilläggskatalogen. Leverantörsantalet avser representerade leverantörer, inte ett verifierat antal juridiska bolag.</li>
            <li>Branschexempel bygger på grupper med minst fem identifierade företag. IT, marknadsföring och utbildning visas inte i dessa exempel.</li>
            <li>Underlagen har olika urval och ska inte summeras. Siffrorna är totalsiffror för sajten, inte utlovad räckvidd eller leads för en enskild ISV.</li>
          </ul>
        </details>
      </div>
    </section>
  );
}