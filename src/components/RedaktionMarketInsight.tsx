import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Eye, Download, Printer, Loader2, Mail } from 'lucide-react';
import { toast } from 'sonner';
import { emailDraft, downloadReport } from '@/lib/wrappedReports';
import { INSIGHT_CHAPTERS } from '../../supabase/functions/manage-partner-reports/marketInsightReport';
import type { MarketInsight } from '../../supabase/functions/manage-partner-reports/marketInsightModel';

type Recipient = { email: string; name: string; company: string; source: string };
type Result = { title: string; model: MarketInsight; html: string; mailHtml: string };
const selectClass = 'h-10 w-full rounded-md border border-input bg-background px-3 text-sm';
const num = (n: number) => n.toLocaleString('sv-SE');

/** D365 Market Insight: a preview built from live data. Nothing is saved or sent from here. */
export default function RedaktionMarketInsight({ invoke, recipients }: { invoke: (action: string, extra?: Record<string, unknown>) => Promise<Result>; recipients: Recipient[] }) {
  const [period, setPeriod] = useState('year');
  const [start, setStart] = useState(''); const [end, setEnd] = useState('');
  const [intro, setIntro] = useState('');
  const [comments, setComments] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [search, setSearch] = useState(''); const [selected, setSelected] = useState<string[]>([]);
  useEffect(() => { setResult(null); }, [period, start, end, intro, comments]);
  const file = result ? `d365-market-insight-${result.model.start}-till-${result.model.end}.html` : '';
  async function build() {
    setBusy(true);
    try { setResult(await invoke('wrapped_insight', { period, start: start || undefined, end: end || undefined, intro, comments: Object.fromEntries(Object.entries(comments).filter(([, v]) => v.trim())) })); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Rapporten kunde inte skapas.'); } finally { setBusy(false); }
  }
  function print() {
    if (!result) return;
    const url = URL.createObjectURL(new Blob([result.html.replace('</body>', '<script>window.onload=function(){window.print()}</script></body>')], { type: 'text/html' }));
    if (!window.open(url, '_blank')) toast.error('Webbläsaren stoppade det nya fönstret. Tillåt popupfönster och försök igen.');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  const visible = recipients.filter(r => `${r.company} ${r.name} ${r.email}`.toLowerCase().includes(search.toLowerCase()));
  return <div className="space-y-8">
    <p className="max-w-3xl text-sm text-muted-foreground">Marknadsrapporten för hela ekosystemet: ERP, CRM &amp; Customer Experience, AI &amp; Power Platform och tilläggslösningar. Den byggs från aktuella data varje gång, så hämta rapporten som fil när du vill bevara en godkänd version.</p>
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="space-y-5">
        <div className="space-y-2"><Label htmlFor="insight-period">Mätperiod</Label><select id="insight-period" className={selectClass} value={period} onChange={e => setPeriod(e.target.value)}><option value="quarter">Senaste tre månaderna</option><option value="half">Senaste sex månaderna</option><option value="year">Senaste tolv månaderna</option><option value="since">Sedan första registrerade besöket</option><option value="custom">Egen period</option></select></div>
        {period === 'custom' && <div className="grid grid-cols-2 gap-3"><div className="space-y-2"><Label htmlFor="insight-start">Från</Label><Input id="insight-start" type="date" value={start} onChange={e => setStart(e.target.value)} /></div><div className="space-y-2"><Label htmlFor="insight-end">Till</Label><Input id="insight-end" type="date" value={end} onChange={e => setEnd(e.target.value)} /></div></div>}
        <details className="rounded-md border border-border p-4"><summary className="cursor-pointer text-sm font-medium">Redaktionens kommentar per kapitel (valfritt)</summary>
          <div className="mt-4 space-y-4">{INSIGHT_CHAPTERS.map((title, i) => <div key={title} className="space-y-1.5"><Label htmlFor={`insight-comment-${i + 1}`}>{String(i + 1).padStart(2, '0')} {title}</Label><Textarea id={`insight-comment-${i + 1}`} rows={2} maxLength={2000} value={comments[i + 1] || ''} onChange={e => setComments(c => ({ ...c, [i + 1]: e.target.value }))} /></div>)}</div>
        </details>
        <div className="space-y-2"><Label htmlFor="insight-intro">Hälsning i mejlet</Label><Textarea id="insight-intro" rows={4} maxLength={3000} value={intro} onChange={e => setIntro(e.target.value)} placeholder="Hej! Här kommer de viktigaste insikterna ur D365 Market Insight." /></div>
        <Button disabled={busy} onClick={build}>{busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Eye className="mr-2 h-4 w-4" />}Skapa förhandsvisning</Button>
        {result && <div className="space-y-3 border-t border-border pt-4 text-sm"><p className="text-muted-foreground">Mätperiod {result.model.start} till {result.model.end}. Underlag: {num(result.model.data.pageviews)} sidvisningar och {num(result.model.data.visitors)} besökaridentiteter, efter att {num(result.model.data.internal + result.model.data.bots)} interna sidvisningar och robotbesök räknats bort.</p>
          <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={print}><Printer className="mr-2 h-4 w-4" />Skriv ut eller spara som PDF</Button><Button variant="outline" onClick={() => downloadReport(result.html, file, 'text/html')}><Download className="mr-2 h-4 w-4" />Hämta rapporten som fil</Button></div></div>}
      </div>
      <div className="space-y-4 lg:border-l lg:border-border lg:pl-8">
        <h3 className="text-lg font-semibold">Mejlunderlag <span className="text-sm font-normal text-muted-foreground">({selected.length} valda)</span></h3>
        <p className="text-sm text-muted-foreground">Ett kort mejl med de viktigaste insikterna och hela rapporten som bifogad fil. Du skickar det själv från ditt mejlprogram, mottagarna läggs som dold kopia.</p>
        <Input value={search} onChange={e => setSearch(e.target.value)} aria-label="Sök mottagare" placeholder="Sök företag eller kontakt" />
        <div className="max-h-72 divide-y divide-border overflow-y-auto">{visible.map(r => <label key={r.email} className="flex cursor-pointer items-start gap-3 py-3"><Checkbox aria-label={`Välj ${r.email}`} checked={selected.includes(r.email)} onCheckedChange={v => setSelected(s => v === true ? [...new Set([...s, r.email])] : s.filter(e => e !== r.email))} className="mt-1" /><span className="min-w-0"><span className="block text-sm font-medium">{r.name || r.company || r.email}</span><span className="block break-all text-xs text-muted-foreground">{r.email}</span><span className="block text-xs text-muted-foreground">{r.company} · {r.source}</span></span></label>)}{!visible.length && <p className="py-6 text-sm text-muted-foreground">Inga matchande kontakter.</p>}</div>
        <Button variant="outline" disabled={!result || !selected.length} onClick={() => { if (result) downloadReport(emailDraft(result.mailHtml, result.title, selected, true, { filename: file, content: result.html }), 'd365-market-insight.eml', 'message/rfc822'); }}><Mail className="mr-2 h-4 w-4" />Hämta mejlunderlag</Button>
      </div>
    </div>
    {result && <iframe title="Market Insight förhandsvisning" sandbox="" srcDoc={result.html} className="h-[80vh] w-full rounded-md border border-border bg-background" />}
  </div>;
}
