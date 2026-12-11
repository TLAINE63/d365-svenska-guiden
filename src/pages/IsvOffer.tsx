import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Check, Download, ExternalLink, Minus } from 'lucide-react';
import { toast } from 'sonner';
import SEOHead from '@/components/SEOHead';
import { Button } from '@/components/ui/button';
import IsvProductPresentation from '@/components/isv/IsvProductPresentation';
import IsvVendorPresentation from '@/components/isv/IsvVendorPresentation';
import IsvOrderDialog from '@/components/IsvOrderDialog';
import IsvOfferReach from '@/components/isv/IsvOfferReach';
import IsvSolutionCard from '@/components/isv/IsvSolutionCard';
import { isvProductContexts } from '@/lib/isvSolutionCard';
import partnerData from '@/data/partnerData.json';
import { supabase } from '@/integrations/supabase/client';
import { useIsvSolutions } from '@/hooks/useIsvSolutions';
import { isvProductPath } from '@/lib/isvPresentation';
import { isvOrderPrice, isvOrderRegularPrice, ISV_FIRST_YEAR_START } from '@/lib/isvOrder';
import { isvOfferKr, isvOfferPath, isvOfferRef, isvOfferPeriod, isvOfferPriceFacts, isvOfferStart } from '@/lib/isvOffer';
import { ISV_BENEFITS } from '@/utils/partnerProfileTerms';
import { ORGANIZATION } from '@/data/organization';
import { nowrapBrand } from '@/lib/nowrapBrand';

interface OfferVendor { slug: string; name: string; website: string | null; logo_url: string | null; description: string | null }
const EXAMPLE_LABEL = 'Exempel på er presentation med ISV Presence. Ingen publik Premiumvisning är aktiverad.';
const ORDER_LABEL = 'Beställ ISV Presence 2027';

/** Vad som visas i dag och med ISV Presence, enligt gällande visningsregler och villkor. */
const COMPARE: [string, string | false, string][] = [
  ['Produkten finns i katalogen med beskrivning och användningsområden', 'Ja', 'Ja'],
  ['Logotyp', false, 'Ja, när produkten är verifierad'],
  ['Länk till er webbplats', false, 'Ja, när produkten är verifierad'],
  ['Kontaktperson med e-post och telefon', false, 'Ja, när produkten är verifierad'],
  ['Produktbilder och fördjupade funktioner', false, 'Ja'],
  ['Demofilm', false, 'Ja'],
  ['Kundcase', false, 'Upp till tre per produkt'],
  ['Märkena Verifierad ISV och Verifierad tilläggslösning', false, 'Efter redaktionens granskning, kan inte köpas'],
  ['Ordning i katalogen och i rekommendationer', 'Neutral', 'Samma neutrala ordning'],
];

/**
 * Personligt ISV Presence-erbjudande. Öppnas med leverantörens egen produkt i samma mall som betalande
 * leverantörer har, märkt som exempel. Länken ger bara läsning; ingen publik status ändras av ett besök.
 */
export default function IsvOffer() {
  const { token, vendorSlug } = useParams();
  const ref = isvOfferRef(vendorSlug, token);
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const internal = params.get('intern') === '1';
  const [order, setOrder] = useState(false);
  const { data: vendor, isLoading, isError } = useQuery({
    queryKey: ['isv-offer', ref.vendor, ref.token],
    retry: false,
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke('isv-offer', { body: { ...ref, action: 'get' } });
      if (error || !data?.vendor) throw new Error('offer');
      return data.vendor as OfferVendor;
    },
  });
  const all = useIsvSolutions();
  const products = vendor ? all.filter((s) => s.vendorSlug === vendor.slug) : [];
  const selected = products.find((s) => s.id === params.get('produkt')) ?? products[0];

  // Kampanjens egna steg. Interna granskningar från Redaktionen räknas inte.
  const sent = useRef(new Set<string>());
  const event = (name: 'viewed' | 'pdf' | 'order_started' | 'ordered', order_id?: string) => {
    if (internal || !vendor || (sent.current.has(name) && name !== 'ordered')) return;
    sent.current.add(name);
    void supabase.functions.invoke('isv-offer', { body: { vendor: vendor.slug, action: 'event', event: name, ...(order_id ? { order_id } : {}) } }).catch(() => undefined);
  };
  // Adressen är bara leverantörens kortnamn. Äldre länkar med nyckel rättas utan nytt besök.
  const named = !!vendor && vendorSlug === vendor.slug && !token;
  useEffect(() => {
    if (vendor && !named) { const q = params.toString(); navigate(`${isvOfferPath(vendor.slug)}${q ? `?${q}` : ''}`, { replace: true }); }
    else if (vendor) event('viewed');
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [vendor?.slug, named]);

  const start = isvOfferStart(); const period = isvOfferPeriod(start); const facts = isvOfferPriceFacts();
  const selection = { kind: 'isv' as const, extra_apps: 0, mediation: false, start_date: start };
  const openOrder = () => { setOrder(true); event('order_started'); };
  async function pdf() {
    if (!vendor) return;
    try {
      const { generateOfferDecisionPdf } = await import('@/utils/generateOfferDecisionPdf');
      const blob = await generateOfferDecisionPdf({ kind: 'isv', company: vendor.name, extraApps: 0, startDate: start, price: isvOrderPrice(selection), regular: isvOrderRegularPrice(selection) });
      const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'd365se-beslutsunderlag-isv-presence.pdf'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
      event('pdf');
    } catch { toast.error('Beslutsunderlaget kunde inte skapas.'); }
  }
  const thomas = ORGANIZATION.advisors[0];
  const seo = <SEOHead title="ISV Presence 2027 | Individuellt erbjudande" description="Individuellt erbjudande om ISV Presence på d365.se." noIndex webPageSchema={false} />;

  if (isLoading) return <main className="min-h-screen bg-background flex items-center justify-center">{seo}<p className="text-muted-foreground">Hämtar ert erbjudande…</p></main>;
  if (isError || !vendor) return (
    <main className="min-h-screen bg-background">{seo}
      <div className="max-w-2xl mx-auto px-5 py-24">
        <h1 className="text-3xl font-semibold mb-4">Länken gäller inte längre</h1>
        <p className="text-muted-foreground mb-6">Erbjudandet kan ha ersatts av en ny länk. Hör av er så skickar vi en aktuell.</p>
        <Button asChild><a href={`mailto:${thomas.email}?subject=${encodeURIComponent('ISV Presence 2027')}`}>Mejla {thomas.name}</a></Button>
      </div>
    </main>
  );

  return (
    <div className="min-h-screen bg-background text-foreground" data-next-step-block>
      {seo}
      <header className="sticky top-0 z-40 bg-[hsl(var(--hero-dark))] text-white" style={{ borderBottom: '3px solid hsl(var(--signature))' }}>
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <img src="/d365-logo.svg" alt="d365.se" width="150" height="40" className="h-9 w-auto shrink-0" />
            <span className="hidden md:block text-sm text-white/70 truncate">ISV Presence 2027 · Erbjudande till {vendor.name}</span>
          </div>
          <Button size="sm" onClick={openOrder} className="shrink-0">{ORDER_LABEL}</Button>
        </div>
      </header>

      <main>
        <section className="max-w-6xl mx-auto px-5 sm:px-8 pt-10 sm:pt-14 pb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary mb-3">ISV Presence 2027 · Ett individuellt erbjudande till {vendor.name}</p>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight max-w-4xl">Så här kan era produkter synas på d365.se under 2027</h1>
          <p className="mt-5 text-lg text-muted-foreground max-w-3xl">{nowrapBrand(`Era lösningar finns redan i vårt register över tilläggslösningar för Dynamics 365. Vi har förberett ett exempel utifrån de uppgifter som finns om ${vendor.name} i dag.`)}</p>
          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Button size="lg" onClick={openOrder}>{ORDER_LABEL}<ArrowRight className="w-4 h-4" /></Button>
            <Button size="lg" variant="outline" onClick={pdf}><Download className="w-4 h-4" />Ladda ner beslutsunderlag (PDF)</Button>
          </div>
          <p className="mt-4 text-sm text-muted-foreground"><strong className="text-foreground">Introduktionspris 2027: {isvOfferKr(facts.intro)} exkl. moms.</strong> Ingen demonstration eller säljmöte behövs.</p>
          {products.length > 1 && (
            <div className="mt-8">
              <h2 className="text-sm font-semibold mb-3">Era registrerade produkter ({products.length}). Välj vilken exemplet ska visa:</h2>
              <div className="flex flex-wrap gap-2">
                {products.map((p) => (
                  <button key={p.id} type="button" aria-pressed={p.id === selected?.id}
                    onClick={() => setParams((prev) => { const next = new URLSearchParams(prev); next.set('produkt', p.id); return next; }, { replace: true, preventScrollReset: true })}
                    className={`rounded-md border px-3 py-2 text-sm text-left transition-colors ${p.id === selected?.id ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:border-primary'}`}>{p.name}</button>
                ))}
              </div>
            </div>
          )}
        </section>

        {selected && (
          <section aria-label="Exempel på er presentation" className="max-w-[76rem] mx-auto px-2 sm:px-4 pb-4">
            <div className="rounded-lg border-2 border-primary/50 overflow-hidden shadow-lg">
              <p className="bg-primary text-primary-foreground text-sm font-semibold px-5 py-3">{EXAMPLE_LABEL}</p>
              <IsvProductPresentation key={selected.id} solution={selected} example={{ logoUrl: vendor.logo_url, website: vendor.website }} />
              <p className="bg-muted text-sm text-muted-foreground px-5 py-3 border-t border-border">Exemplet bygger på uppgifter som redan finns i registret. Tomma ytor fylls med ert eget material. Knapparna i exemplet är inte aktiva.</p>
            </div>
          </section>
        )}

        {selected && (() => {
          const ctx = isvProductContexts(selected, partnerData);
          return (
            <section aria-label="Exempel på ert produktkort" className="max-w-6xl mx-auto px-5 sm:px-8 pt-12 pb-4" data-offer-card-example>
              <h2 className="text-2xl sm:text-3xl font-bold">Så möter köparen {selected.name} i listor och på sidor</h2>
              <p className="mt-2 text-muted-foreground max-w-3xl">Produktkortet är ofta första mötet med er lösning. Med ISV Presence visas kortet i den mörkblå utformningen, i samma ordning som i dag.</p>
              <div className="mt-6 rounded-lg border border-border overflow-hidden">
                <p className="bg-muted text-sm font-semibold px-5 py-3 border-b border-border">Exempel på ert produktkort med ISV Presence. Ingen publik Premiumvisning är aktiverad.</p>
                <div className="grid gap-8 p-5 sm:p-8 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
                  <div>
                    <h3 className="text-sm font-semibold mb-3">I tilläggskatalogen</h3>
                    <IsvSolutionCard solution={selected} vendor={vendor} example={{ logoUrl: vendor.logo_url }} heading="p" fill={false} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold mb-3">På bransch-, applikations- och partnersidor</h3>
                    <div className="max-w-md"><IsvSolutionCard solution={selected} variant="compact" vendor={vendor} example={{ logoUrl: vendor.logo_url }} heading="p" fill={false} /></div>
                    <h3 className="text-sm font-semibold mt-8 mb-3">Här kan {selected.name} visas enligt dagens uppgifter</h3>
                    <ul className="space-y-2 text-sm">
                      <li className="flex items-start gap-2"><Check className="w-4 h-4 mt-0.5 shrink-0 text-accent" aria-hidden="true" /><span>{nowrapBrand(`Tilläggskatalogen, under ${(selected.products?.length ? selected.products : ['Business Central']).join(', ')}.`)}</span></li>
                      {ctx.industries.length > 0 && <li className="flex items-start gap-2"><Check className="w-4 h-4 mt-0.5 shrink-0 text-accent" aria-hidden="true" /><span>Branschsidorna för {ctx.industries.map((i) => i.name).join(', ')}.</span></li>}
                      {ctx.partners.length > 0 && <li className="flex items-start gap-2"><Check className="w-4 h-4 mt-0.5 shrink-0 text-accent" aria-hidden="true" /><span>Partnerprofilerna för era registrerade produktpartners: {ctx.partners.map((p) => p.name).join(', ')}.</span></li>}
                      <li className="flex items-start gap-2"><Check className="w-4 h-4 mt-0.5 shrink-0 text-accent" aria-hidden="true" /><span>Er egen företagsprofil.</span></li>
                    </ul>
                    <p className="mt-4 text-sm text-muted-foreground">{nowrapBrand('På sidorna om respektive Dynamics 365-applikation väljer redaktionen några exempel per område. Urvalet och ordningen påverkas inte av ISV Presence.')}</p>
                  </div>
                </div>
              </div>
            </section>
          );
        })()}

        {products.length > 0 && (
          <section aria-label="Exempel på er företagsprofil" className="max-w-[76rem] mx-auto px-2 sm:px-4 pt-10 pb-4" data-offer-vendor-example>
            <div className="max-w-6xl mx-auto px-3 sm:px-4 mb-5">
              <h2 className="text-2xl sm:text-3xl font-bold">Er företagsprofil</h2>
              <p className="mt-2 text-muted-foreground max-w-3xl">Med ISV Presence får {vendor.name} också en egen företagssida som samlar era produkter, er beskrivning och era kontaktvägar.</p>
            </div>
            <div className="rounded-lg border border-border overflow-hidden">
              <p className="bg-muted text-sm font-semibold px-5 py-3 border-b border-border">Exempel på er företagsprofil med ISV Presence. Ingen publik företagsprofil är aktiverad.</p>
              <IsvVendorPresentation vendor={vendor} products={products} example />
            </div>
          </section>
        )}

        {selected && (
          <section className="max-w-6xl mx-auto px-5 sm:px-8 py-8">
            <details className="group rounded-lg border border-border bg-card">
              <summary className="cursor-pointer list-none px-5 py-4 font-semibold flex items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">Jämför med er nuvarande Grundprofil<ArrowRight className="w-4 h-4 shrink-0 transition-transform group-open:rotate-90" /></summary>
              <div className="px-5 pb-5">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm min-w-[36rem]">
                    <thead><tr className="text-left border-b border-border"><th className="py-3 pr-4 font-semibold">Vad som visas</th><th className="py-3 pr-4 font-semibold">Grundprofil i dag, kostnadsfri</th><th className="py-3 font-semibold">Med ISV Presence</th></tr></thead>
                    <tbody>{COMPARE.map(([what, basic, presence]) => (
                      <tr key={what} className="border-b border-border last:border-0 align-top">
                        <td className="py-3 pr-4">{what}</td>
                        <td className="py-3 pr-4 text-muted-foreground">{basic === false ? <span className="inline-flex items-center gap-1.5"><Minus className="w-4 h-4" aria-hidden="true" />Visas inte</span> : basic}</td>
                        <td className="py-3"><span className="inline-flex items-start gap-1.5"><Check className="w-4 h-4 mt-0.5 shrink-0 text-accent" aria-hidden="true" />{presence}</span></td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
                <a href={isvProductPath(selected.id)} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline underline-offset-4">Öppna er nuvarande sida för {selected.name} på d365.se<ExternalLink className="w-4 h-4" /></a>
              </div>
            </details>
          </section>
        )}

        <section id="erbjudande" className="bg-muted/40 border-y border-border">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-12 sm:py-16 grid lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] gap-10 lg:gap-14">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold">Gör era lösningar synliga under hela 2027</h2>
              <h3 className="mt-7 font-semibold">Detta ingår i ISV Presence</h3>
              <ul className="mt-4 space-y-3">{ISV_BENEFITS.map((b) => <li key={b} className="flex gap-3"><Check className="w-5 h-5 shrink-0 mt-0.5 text-accent" aria-hidden="true" /><span>{nowrapBrand(b)}</span></li>)}</ul>
              <h3 className="mt-8 font-semibold">Så går det till efter beställning</h3>
              <ol className="mt-4 space-y-2 list-decimal pl-5 marker:font-semibold">
                <li>Ni får en orderbekräftelse via e-post.</li>
                <li>Vi kontrollerar företag, kontaktuppgifter och beställning.</li>
                <li>ISV Presence och de produktprofiler som ingår aktiveras.</li>
                <li>Ni kompletterar bilder, produktfakta och kundcase.</li>
                <li>Den fördjupade presentationen publiceras.</li>
              </ol>
              <p className="mt-6 text-sm text-muted-foreground">Kontaktvägar, logotyp och webblänk visas när kontrollen är klar. Verifiering beslutas av d365.se-redaktionen och följer inte automatiskt av beställning eller betalning.</p>
            </div>
            <div className="rounded-lg border border-border bg-card p-6 sm:p-8 self-start">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Introduktionserbjudande 2027</p>
              <p className="mt-3 text-4xl sm:text-5xl font-bold whitespace-nowrap">{isvOfferKr(facts.intro)}</p>
              <p className="text-sm text-muted-foreground">exkl. moms, första avtalsåret</p>
              {period.start < ISV_FIRST_YEAR_START && <p className="mt-3 text-sm font-medium">Beställer ni före årsskiftet ingår resten av 2026 utan kostnad. Visningen kan starta direkt efter godkännande.</p>}
              <dl className="mt-6 space-y-3 text-sm">
                <div className="flex justify-between gap-4 border-t border-border pt-3"><dt className="text-muted-foreground">Avtalsperiod</dt><dd className="font-medium text-right whitespace-nowrap">{period.start} till {period.end}</dd></div>
                <div className="flex justify-between gap-4 border-t border-border pt-3"><dt className="text-muted-foreground">Produkter som ingår</dt><dd className="font-medium text-right">{facts.included}{products.length > facts.included ? ` av era ${products.length} registrerade` : ''}</dd></div>
                <div className="flex justify-between gap-4 border-t border-border pt-3"><dt className="text-muted-foreground">Ytterligare produkter</dt><dd className="font-medium text-right">{isvOfferKr(facts.extra)} per produkt och år</dd></div>
                <div className="flex justify-between gap-4 border-t border-border pt-3"><dt className="text-muted-foreground">Ordinarie årsavgift från år två</dt><dd className="font-medium text-right whitespace-nowrap">{isvOfferKr(facts.regular)}</dd></div>
              </dl>
              <p className="mt-4 text-xs text-muted-foreground">Introduktionspriset gäller de första {facts.seats} nya ISV-leverantörerna. Avgiften faktureras årsvis i förskott.</p>
              <Button size="lg" className="mt-6 w-full" onClick={openOrder}>{ORDER_LABEL}<ArrowRight className="w-4 h-4" /></Button>
              <button type="button" onClick={pdf} className="mt-4 w-full text-sm font-semibold text-primary underline underline-offset-4 inline-flex items-center justify-center gap-1.5"><Download className="w-4 h-4" />Ladda ner beslutsunderlag som PDF</button>
            </div>
          </div>
        </section>

        <IsvOfferReach currentVendorSlug={vendor.slug} />

        <section className="max-w-6xl mx-auto px-5 sm:px-8 py-10 text-sm text-muted-foreground space-y-3">
          <p className="text-base text-foreground">Frågor? Mejla {thomas.name} på <a className="text-primary underline underline-offset-4" href={`mailto:${thomas.email}?subject=${encodeURIComponent(`ISV Presence 2027, ${vendor.name}`)}`}>{thomas.email}</a>.</p>
          <p>Erbjudandet är personligt för {vendor.name} och kan delas internt. Länken ger ingen rätt att ändra uppgifter.</p>
          <p>Vi ser när erbjudandet öppnas, när beslutsunderlaget hämtas och när en beställning påbörjas. Besöket räknas inte in i sajtens vanliga besöksstatistik.</p>
          <p>{ORGANIZATION.name} drivs av {ORGANIZATION.legalName}.</p>
        </section>
      </main>
      <IsvOrderDialog open={order} onOpenChange={setOrder} company={vendor.name} offerVendor={vendor.slug} defaultStart={start} onPdf={() => event('pdf')} onOrdered={(id) => event('ordered', id)} />
    </div>
  );
}
