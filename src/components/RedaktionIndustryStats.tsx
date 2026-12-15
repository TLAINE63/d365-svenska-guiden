import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { Building2, ChevronRight, ArrowLeft, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { STANDARD_INDUSTRIES } from '@/data/standardIndustries';
import { INDUSTRY_IMAGES } from '@/data/industryImages';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { companyShare, sizeLabel, sizeOrder, type IndustryStatistics } from '@/lib/industryStatistics';
const number = (n: number) => n.toLocaleString('sv-SE');
export default function RedaktionIndustryStats({ token, onSessionExpired }: { token: string | null; onSessionExpired: () => void }) {
  const [params, setParams] = useSearchParams();
  const slug = params.get('statistik-bransch');
  const year = params.get('statistik-ar') || 'alla';
  const query = useQuery({
    queryKey: ['industry-statistics', token], enabled: Boolean(token),
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke('industry-stats', { body: { token } });
      if (error || data?.error) {
        const failed = new Error(data?.error || 'Branschstatistiken kunde inte hämtas.');
        if ((error as any)?.context?.status === 401) (failed as any).expired = true;
        throw failed;
      }
      return data as IndustryStatistics;
    }, retry: false, staleTime: 60_000,
  });
  useEffect(() => { if ((query.error as any)?.expired) onSessionExpired(); }, [query.error, onSessionExpired]);
  const choose = (value: string | null) => setParams((previous) => {
    const next = new URLSearchParams(previous);
    if (value) next.set('statistik-bransch', value); else next.delete('statistik-bransch');
    next.delete('statistik-ar'); return next;
  });
  const data = query.data;
  const selected = data?.groups.find(g => g.slug === slug);
  const title = STANDARD_INDUSTRIES.find(i => i.slug === slug)?.name || 'Ej klassificerad';
  const years = [...new Set(selected?.months.map(m => m.month.slice(0, 4)) || [])].sort().reverse();
  const months = selected?.months.filter(m => year === 'alla' || m.month.startsWith(year)).slice().reverse() || [];
  return <div className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h2 className="text-2xl font-semibold">Branschstatistik</h2><p className="mt-2 max-w-3xl text-sm text-muted-foreground">Identifierade företag som har besökt d365.se, grupperade efter företagets registrerade bransch. Alla tillgängliga uppgifter, inte antal enskilda personer.</p></div>
      <Button variant="outline" disabled={query.isFetching} onClick={() => query.refetch()}><RefreshCw className="mr-2 h-4 w-4" />Hämta om statistiken</Button>
    </div>
    {query.isPending && <p role="status">Hämtar branschstatistik…</p>}
    {query.isError && <p role="alert" className="text-destructive">{query.error.message} Försök med Hämta om statistiken.</p>}
    {data && <>
      <div className="rounded-lg border bg-muted/40 p-4 text-sm">
        <p><strong>{number(data.companies)} identifierade företag på d365.se</strong>. Senaste Snitcher-synk: {data.synced_at?.slice(0, 10) || 'Uppgift saknas'}. Tidigaste observation: {data.first_seen?.slice(0, 10) || 'Uppgift saknas'}.</p>
        <p className="mt-2 text-muted-foreground">Besök från hem- och mobilnät och utan statistiksamtycke kan inte knytas till en bransch. {number(data.excluded_companies)} företag utan registrerad publik d365.se-sida räknas inte med. Siffrorna är inte bekräftad köpavsikt.</p>
      </div>
      {!selected ? <>
        {slug && <p role="alert">Branschen finns inte. Välj en ruta nedan.</p>}
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5" aria-label="Branscher med statistik">
          {STANDARD_INDUSTRIES.map(industry => {
            const group = data.groups.find(g => g.slug === industry.slug);
            return <button key={industry.slug} type="button" aria-label={`Visa statistik för ${industry.name}`} onClick={() => choose(industry.slug)} className="overflow-hidden rounded-xl border bg-card text-left shadow-sm transition-shadow hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
              {INDUSTRY_IMAGES[industry.slug] && <img src={INDUSTRY_IMAGES[industry.slug]} alt="" className="h-28 w-full object-cover" loading="lazy" />}
              <div className="p-3"><h3 className="font-semibold">{industry.name}</h3><p className="mt-2 text-3xl font-semibold">{number(group?.companies || 0)}</p><p className="text-sm text-muted-foreground">identifierade företag</p><p className="mt-3 flex items-center justify-between gap-2 text-sm"><span>Storlek, månader och besökta sidor</span><ChevronRight className="h-4 w-4 shrink-0" /></p></div>
            </button>;
          })}
        </div>
        <p className="text-xs text-muted-foreground">Rutornas bilder är symbolbilder från sajtens branschöversikt. Noll betyder inga identifierade företag i underlaget, inte att branschen saknar besökare.</p>
        <Button variant="outline" onClick={() => choose('unmapped')}><Building2 className="mr-2 h-4 w-4" />Ej klassificerad: {number(data.groups.find(g => g.slug === 'unmapped')?.companies || 0)} företag</Button>
      </> : <>
        <Button variant="outline" onClick={() => choose(null)}><ArrowLeft className="mr-2 h-4 w-4" />Alla branscher</Button>
        <h3 className="text-2xl font-semibold">{title}</h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <Metric label="Identifierade företag" value={selected.companies} note="Varje företag räknas en gång i totalen." />
          <Metric label="Sidvisningar på branschens innehåll" value={selected.content_views} note="Branschsidan och branschartikeln, alla besökares trafik." />
          <Metric label="Besökaridentiteter på innehållet" value={selected.content_visitors} note="Inte kopplade till identifierade företag. Inte antal personer." />
        </div>
        <Card><CardHeader><CardTitle as="h4">Företagsstorlek</CardTitle><p className="text-sm text-muted-foreground">Andel av branschens identifierade företag, inklusive saknade storleksuppgifter.</p></CardHeader><CardContent>
          {selected.sizes.length ? <ul className="space-y-4">{selected.sizes.slice().sort((a, b) => sizeOrder(a.label) - sizeOrder(b.label)).map(s => <li key={s.label}><div className="flex flex-wrap justify-between gap-2 text-sm"><span>{sizeLabel(s.label)}</span><span>{number(s.companies)} företag · {companyShare(s.companies, selected.companies).toLocaleString('sv-SE')} %</span></div><div className="mt-1 h-2 rounded bg-muted"><div className="h-2 rounded bg-primary" style={{ width: `${companyShare(s.companies, selected.companies)}%` }} /></div></li>)}</ul> : <p>Inga identifierade företag i underlaget.</p>}
        </CardContent></Card>
        <Card><CardHeader><div className="flex flex-wrap items-center justify-between gap-3"><CardTitle as="h4">Månad för månad</CardTitle><label className="flex items-center gap-2 text-sm">År<select aria-label="År i månadsstatistiken" value={year} onChange={e => setParams(previous => { const next = new URLSearchParams(previous); next.set('statistik-ar', e.target.value); return next; })} className="rounded border bg-background p-2"><option value="alla">Alla år</option>{years.map(y => <option key={y}>{y}</option>)}</select></label></div>
          <p className="text-sm text-muted-foreground">Snitcher sparar första och senaste observationen per företag, inte varje besök. Månaderna nedan är observationer, inte månadsvisa besökarantal. Observationens datum kan även omfatta företagets besök på andra sajter i samma Snitcher-underlag.</p>
        </CardHeader><CardContent>
          <div className="overflow-x-auto"><table className="w-full text-sm"><caption className="sr-only">Företagsobservationer och separat trafik på branschinnehåll per månad</caption><thead><tr className="border-b text-left"><th className="p-2">Månad (UTC)</th><th className="p-2">Först observerade företag</th><th className="p-2">Senast observerade företag</th><th className="p-2">Sidvisningar på innehåll</th><th className="p-2">Besökaridentiteter på innehåll</th></tr></thead><tbody>{months.map(m => <tr key={m.month} className="border-b"><th scope="row" className="whitespace-nowrap p-2 text-left font-normal">{m.month}</th><td className="p-2">{number(m.first_seen)}</td><td className="p-2">{number(m.last_seen)}</td><td className="p-2">{number(m.content_views)}</td><td className="p-2">{number(m.content_visitors)}</td></tr>)}</tbody></table></div>
          <p className="mt-3 text-xs text-muted-foreground">Trafikkolumnerna gäller endast branschsidan och branschartikeln. Den anonyma trafiken kan inte kopplas till besökarens bransch. Månadens identiteter kan återkomma i andra månader och ska inte summeras till en unik total.</p>
        </CardContent></Card>
        <Card><CardHeader><CardTitle as="h4">Sidor som branschens företag har besökt</CardTitle><p className="text-sm text-muted-foreground">Antal identifierade företag per sida, inte antal sidvisningar. Ett företag kan förekomma på flera sidor. Sidorna gäller hela det sparade underlaget, inte det valda året.</p></CardHeader><CardContent>
          {selected.pages.length ? <><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b"><th className="p-2 text-left">Sida på d365.se</th><th className="p-2 text-right">Företag</th></tr></thead><tbody>{selected.pages.map(p => <tr key={p.path} className="border-b"><td className="break-all p-2"><a href={p.path} target="_blank" rel="noopener noreferrer" className="underline">{p.path}</a></td><td className="p-2 text-right">{number(p.companies)}</td></tr>)}</tbody></table></div><p className="mt-3 text-xs text-muted-foreground">Visar {selected.pages.length} av {number(selected.page_count)} registrerade sidor. De mest besökta visas först.</p></> : <p>Inga registrerade sidor i denna bransch.</p>}
        </CardContent></Card>
        <details className="rounded-lg border p-4"><summary className="cursor-pointer font-medium">Vilka källbranscher ingår?</summary><p className="mt-3 text-sm text-muted-foreground">Företagets bransch kommer från Snitcher, aldrig från sidan det läst. Okända branscher ligger i Ej klassificerad. Det här är en intern redaktionsvy, dela endast sammanställda siffror med partners.</p><ul className="mt-3 space-y-1 text-sm">{selected.source_labels.map(s => <li key={s.label}>{s.label}: {number(s.companies)} företag</li>)}</ul></details>
      </>}
    </>}
  </div>;
}
function Metric({ label, value, note }: { label: string; value: number; note: string }) {
  return <div className="rounded-xl border bg-card p-4"><p className="text-sm font-medium">{label}</p><p className="mt-2 text-3xl font-semibold">{number(value)}</p><p className="mt-2 text-xs text-muted-foreground">{note}</p></div>;
}
