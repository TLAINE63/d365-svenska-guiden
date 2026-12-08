import { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { MARKET_PULSE } from '@/data/marketPulse';
import { MARKET_INTEREST, type InterestRow } from '@/data/marketInterest';
import { mapMarketPulse } from '@/lib/marketPulse';
import { STANDARD_INDUSTRIES } from '@/data/standardIndustries';
import { IDENTIFIED_PARTNER_COUNT } from '@/data/partnerCounts';
import { useIsvSolutions, useIsvVendors } from '@/hooks/useIsvSolutions';
import { isvVendorPath, offerInterestShares } from '@/lib/isvOffer';
import { nowrapBrand } from '@/lib/nowrapBrand';

const fmt = (n: number) => n.toLocaleString('sv-SE').replace(/\s/g, '\u00A0');
const isRows = (v: unknown): v is InterestRow[] => Array.isArray(v) && v.every((r) => r && typeof r.label === 'string' && typeof r.count === 'number');

/**
 * Räckvidd och exempel på erbjudandesidan. Siffrorna är samma öppna 90-dagarsvärden som på /partnerstatistik
 * (public_market_pulse, public_market_interest) och katalogens egna antal. Inga uppskattningar per leverantör.
 */
export default function IsvOfferReach({ currentVendorSlug }: { currentVendorSlug: string }) {
  const [pulse, setPulse] = useState(MARKET_PULSE);
  const [interest, setInterest] = useState<InterestRow[]>(MARKET_INTEREST.products);
  useEffect(() => {
    let alive = true;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rpc = (name: string) => (supabase.rpc as any)(name);
    rpc('public_market_pulse').then(({ data }: { data: unknown }) => { const live = mapMarketPulse(data); if (alive && live) setPulse(live); });
    rpc('public_market_interest').then(({ data }: { data: { products?: unknown } | null }) => { if (alive && data && isRows(data.products) && data.products.length) setInterest(data.products); });
    return () => { alive = false; };
  }, []);
  const solutions = useIsvSolutions();
  const vendors = useIsvVendors();
  const vendorCount = new Set(solutions.map((s) => s.vendorSlug).filter(Boolean)).size;
  const examples = Object.values(vendors).filter((v) => v.premium_vendor === true && v.slug !== currentVendorSlug && solutions.some((s) => s.vendorSlug === v.slug)).sort((a, b) => a.name.localeCompare(b.name, 'sv'));
  const shares = offerInterestShares(interest).slice(0, 5);
  const traffic = [
    { value: fmt(pulse.uniqueVisitors), label: 'unika besökare' },
    { value: fmt(pulse.pageViews), label: 'sidvisningar' },
    { value: fmt(pulse.companies), label: 'identifierade besökande företag' },
  ];
  const catalogue = [
    { value: fmt(solutions.length), label: 'registrerade tilläggslösningar' },
    { value: fmt(vendorCount), label: 'ISV-leverantörer' },
    { value: fmt(STANDARD_INDUSTRIES.length), label: 'branscher' },
    { value: fmt(IDENTIFIED_PARTNER_COUNT), label: nowrapBrand('Dynamics 365-partners') },
  ];
  return (
    <section className="max-w-6xl mx-auto px-5 sm:px-8 py-12 sm:py-14" data-offer-reach>
      <h2 className="text-2xl sm:text-3xl font-bold">Vilka ni når på d365.se</h2>
      <p className="mt-3 text-muted-foreground max-w-3xl">{nowrapBrand('d365.se används av företag och organisationer som undersöker, jämför och utvecklar sina lösningar inom Dynamics 365. Siffrorna gäller hela sajten under mätperioden.')}</p>
      <p className="mt-5 text-sm font-semibold">Besök {pulse.periodStart} till {pulse.periodEnd} (90 dagar)</p>
      <dl className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
        {traffic.map((s) => <div key={s.label} className="rounded-lg border border-border bg-card p-4"><dd className="text-3xl font-bold whitespace-nowrap">{s.value}</dd><dt className="mt-1 text-sm text-muted-foreground">{s.label}</dt></div>)}
      </dl>
      <p className="mt-6 text-sm font-semibold">Sajtens innehåll i dag</p>
      <dl className="mt-3 grid grid-cols-2 lg:grid-cols-4 gap-3">
        {catalogue.map((s, i) => <div key={i} className="rounded-lg border border-border bg-card p-4"><dd className="text-2xl font-bold whitespace-nowrap">{s.value}</dd><dt className="mt-1 text-sm text-muted-foreground">{s.label}</dt></div>)}
      </dl>
      {shares.length > 0 && (
        <div className="mt-6">
          <p className="text-sm font-semibold">Besökarnas produktintressen, andel av de sidvisningar som rör ett produktområde</p>
          <ul className="mt-3 space-y-2 max-w-2xl">
            {shares.map((r) => (
              <li key={r.label} className="grid grid-cols-[minmax(0,1fr)_3rem] items-center gap-3 text-sm">
                <div><span>{nowrapBrand(r.label)}</span><div className="mt-1 h-1.5 rounded-full bg-muted" aria-hidden="true"><div className="h-1.5 rounded-full bg-accent" style={{ width: `${r.share}%` }} /></div></div>
                <span className="text-right font-semibold whitespace-nowrap">{r.share}&nbsp;%</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <details className="mt-6 rounded-lg border border-border bg-card text-sm">
        <summary className="cursor-pointer px-4 py-3 font-semibold">Så räknar vi</summary>
        <ul className="px-4 pb-4 space-y-2 text-muted-foreground list-disc pl-9">
          <li>Mätperioden är de senaste 90 dagarna och siffrorna hämtas ur sajtens egen statistik när sidan öppnas.</li>
          <li>Unika besökare räknas per anonymiserad nätverksadress. Flera personer på samma nätverk räknas som en och samma person kan räknas flera gånger från olika nätverk.</li>
          <li>Sidvisningar är alla visade sidor på d365.se, även besök från partners och redaktionen.</li>
          <li>Identifierade företag är organisationer som en extern tjänst har kunnat koppla till ett besök via nätverket. De flesta besök kan inte kopplas till ett företag.</li>
          <li>Produktintressen visar hur de sidvisningar som rör ett produktområde fördelar sig mellan områdena.</li>
          <li>Antalen under Sajtens innehåll räknas ur katalogen i dag.</li>
          <li>Siffrorna beskriver sajten som helhet. Vi lovar inget antal visningar, besök eller förfrågningar för en enskild leverantör eller produkt.</li>
        </ul>
      </details>
      {examples.length > 0 && (
        <div className="mt-10" data-offer-live-examples>
          <h2 className="text-2xl font-bold">ISV Presence i praktiken</h2>
          <p className="mt-3 text-muted-foreground max-w-3xl">{examples.length === 1 ? 'En leverantör har' : `${examples.length} leverantörer har`} ISV Presence i dag. Öppna deras företagsprofiler för att se hur en aktiv presentation ser ut.</p>
          <ul className="mt-4 flex flex-wrap gap-3">
            {examples.map((v) => (
              <li key={v.slug}><a href={isvVendorPath(v.slug)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-4 py-3 font-semibold hover:border-primary transition-colors">{v.name}<ExternalLink className="w-4 h-4 text-muted-foreground" aria-hidden="true" /></a></li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
