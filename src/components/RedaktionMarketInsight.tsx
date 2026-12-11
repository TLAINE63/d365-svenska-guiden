import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Eye, Download, Printer, Loader2, Mail, Save, CheckCircle2, Trash2, FolderOpen } from 'lucide-react';
import { toast } from 'sonner';
import { emailDraft, downloadReport, DRAFT_MAX_RECIPIENTS, type RecipientGroup } from '@/lib/wrappedReports';
import WrappedRecipientFilter from './WrappedRecipientFilter';
import { INSIGHT_CHAPTERS } from '../../supabase/functions/manage-partner-reports/marketInsightReport';
import type { MarketInsight } from '../../supabase/functions/manage-partner-reports/marketInsightModel';
import { WRAPPED_THEMES, suggestedTheme, wrappedTheme } from '../../supabase/functions/manage-partner-reports/wrappedThemes';

type Recipient = { email: string; name: string; company: string; source: string; group?: RecipientGroup };
type Result = { title: string; model: Pick<MarketInsight, 'start' | 'end'> & { data: Pick<MarketInsight['data'], 'pageviews' | 'visitors' | 'internal' | 'bots'> }; html: string; mailHtml: string; saved?: Saved };
type Saved = { id: string; title: string; period_start: string; period_end: string; status: 'draft' | 'approved'; note: string; created_at: string; approved_at: string | null; summary: { pageviews?: number; visitors?: number; internal?: number; bots?: number } };
const selectClass = 'h-10 w-full rounded-md border border-input bg-background px-3 text-sm';
const num = (n: number) => n.toLocaleString('sv-SE');

/** D365 Market Insight: a preview built from live data, with an archive of saved drafts and approved versions. Nothing is sent from here. */
export default function RedaktionMarketInsight({ invoke, recipients }: { invoke: (action: string, extra?: Record<string, unknown>) => Promise<any>; recipients: Recipient[] }) {
  const [period, setPeriod] = useState('year');
  const [start, setStart] = useState(''); const [end, setEnd] = useState('');
  const [intro, setIntro] = useState('');
  const [theme, setTheme] = useState('standard');
  const suggestion = wrappedTheme(suggestedTheme(new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' })));
  const [comments, setComments] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [search, setSearch] = useState(''); const [group, setGroup] = useState<RecipientGroup | 'all'>('all'); const [selected, setSelected] = useState<string[]>([]);
  const [archive, setArchive] = useState<Saved[]>([]); const [note, setNote] = useState(''); const [working, setWorking] = useState('');
  useEffect(() => { setResult(null); }, [period, start, end, intro, comments, theme]);
  const input = () => ({ period, start: start || undefined, end: end || undefined, intro, theme, comments: Object.fromEntries(Object.entries(comments).filter(([, v]) => v.trim())) });
  async function loadArchive() { try { setArchive((await invoke('wrapped_insight_list')).reports || []); } catch (e) { toast.error(e instanceof Error ? e.message : 'Kunde inte läsa arkivet.'); } }
  useEffect(() => { void loadArchive(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  async function archiveAction(action: string, extra: Record<string, unknown>, done: string) {
    setWorking(`${action}${extra.id || ''}`);
    try {
      const r = await invoke(action, extra);
      if (action === 'wrapped_insight_open') { const s: Saved = r.report; setResult({ title: s.title, html: r.report.html, mailHtml: r.report.mail_html, saved: s, model: { start: s.period_start, end: s.period_end, data: { pageviews: s.summary.pageviews || 0, visitors: s.summary.visitors || 0, internal: s.summary.internal || 0, bots: s.summary.bots || 0 } } }); }
      else { if (action === 'wrapped_insight_save') setNote(''); await loadArchive(); if (result?.saved && extra.id === result.saved.id) setResult(null); }
      toast.success(done);
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Det gick inte att genomföra.'); } finally { setWorking(''); }
  }
  const file = result ? `d365-market-insight-${result.model.start}-till-${result.model.end}.html` : '';
  async function build() {
    setBusy(true);
    try { setResult(await invoke('wrapped_insight', input())); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Rapporten kunde inte skapas.'); } finally { setBusy(false); }
  }
  function print() {
    if (!result) return;
    const url = URL.createObjectURL(new Blob([result.html.replace('</body>', '<script>window.onload=function(){window.print()}</script></body>')], { type: 'text/html' }));
    if (!window.open(url, '_blank')) toast.error('Webbläsaren stoppade det nya fönstret. Tillåt popupfönster och försök igen.');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  const visible = recipients.filter(r => group === 'all' || r.group === group).filter(r => `${r.company} ${r.name} ${r.email}`.toLowerCase().includes(search.toLowerCase()));
  return <div className="space-y-8">
    <p className="max-w-3xl text-sm text-muted-foreground">Marknadsrapporten för hela ekosystemet: ERP, CRM &amp; Customer Experience, AI &amp; Power Platform och tilläggslösningar. Förhandsvisningen byggs från aktuella data varje gång. Spara den som utkast för att bevara siffrorna och godkänn den version som ska gälla.</p>
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="space-y-5">
        <div className="space-y-2"><Label htmlFor="insight-period">Mätperiod</Label><select id="insight-period" className={selectClass} value={period} onChange={e => setPeriod(e.target.value)}><option value="quarter">Senaste tre månaderna</option><option value="half">Senaste sex månaderna</option><option value="year">Senaste tolv månaderna</option><option value="since">Sedan första registrerade besöket</option><option value="custom">Egen period</option></select></div>
        {period === 'custom' && <div className="grid grid-cols-2 gap-3"><div className="space-y-2"><Label htmlFor="insight-start">Från</Label><Input id="insight-start" type="date" value={start} onChange={e => setStart(e.target.value)} /></div><div className="space-y-2"><Label htmlFor="insight-end">Till</Label><Input id="insight-end" type="date" value={end} onChange={e => setEnd(e.target.value)} /></div></div>}
        <fieldset className="space-y-2"><legend className="text-sm font-medium">Tema</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Tema">{WRAPPED_THEMES.filter(t => t.id !== 'avslut').map(t => <button key={t.id} type="button" role="radio" aria-checked={theme === t.id} title={t.when} onClick={() => setTheme(t.id)} className={`flex items-center gap-2 rounded-md border px-2.5 py-2 text-left text-sm transition-colors ${theme === t.id ? 'border-foreground bg-muted font-semibold' : 'border-input hover:border-foreground/40'}`}><img src={t.image} alt="" loading="lazy" width={48} height={24} className="h-6 w-12 shrink-0 rounded object-cover" style={{ background: t.header }} /><span className="min-w-0 leading-tight">{t.label}</span></button>)}</div>
          <p className="text-xs text-muted-foreground">{theme === 'standard' ? 'Standard är rapportens fasta, neutrala utseende utan bild.' : `${wrappedTheme(theme).when}. Temat ändrar färger, bild och hälsning, aldrig siffrorna.`}{suggestion.id !== theme && <> Förslag för idag: <button type="button" className="font-semibold text-foreground underline underline-offset-4" onClick={() => setTheme(suggestion.id)}>{suggestion.label}</button>.</>}</p>
        </fieldset>
        <details className="rounded-md border border-border p-4"><summary className="cursor-pointer text-sm font-medium">Redaktionens kommentar per kapitel (valfritt)</summary>
          <div className="mt-4 space-y-4">{INSIGHT_CHAPTERS.map((title, i) => <div key={title} className="space-y-1.5"><Label htmlFor={`insight-comment-${i + 1}`}>{String(i + 1).padStart(2, '0')} {title}</Label><Textarea id={`insight-comment-${i + 1}`} rows={2} maxLength={2000} value={comments[i + 1] || ''} onChange={e => setComments(c => ({ ...c, [i + 1]: e.target.value }))} /></div>)}</div>
        </details>
        <div className="space-y-2"><Label htmlFor="insight-intro">Hälsning i mejlet</Label><Textarea id="insight-intro" rows={4} maxLength={3000} value={intro} onChange={e => setIntro(e.target.value)} placeholder="Hej! Här kommer de viktigaste insikterna ur D365 Market Insight." /></div>
        <Button disabled={busy} onClick={build}>{busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Eye className="mr-2 h-4 w-4" />}Skapa förhandsvisning</Button>
        {result && <div className="space-y-3 border-t border-border pt-4 text-sm">{result.saved && <p className="font-medium">Visar sparad version från {result.saved.created_at.slice(0, 10)} ({result.saved.status === 'approved' ? 'godkänd' : 'utkast'}).</p>}<p className="text-muted-foreground">Mätperiod {result.model.start} till {result.model.end}. Underlag: {num(result.model.data.pageviews)} sidvisningar och {num(result.model.data.visitors)} besökaridentiteter, efter att {num(result.model.data.internal + result.model.data.bots)} interna sidvisningar och robotbesök räknats bort.</p>
          <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={print}><Printer className="mr-2 h-4 w-4" />Skriv ut eller spara som PDF</Button><Button variant="outline" onClick={() => downloadReport(result.html, file, 'text/html')}><Download className="mr-2 h-4 w-4" />Hämta rapporten som fil</Button></div>
          {!result.saved && <div className="space-y-2 rounded-md border border-border p-4"><Label htmlFor="insight-note">Spara i arkivet</Label><Input id="insight-note" maxLength={300} value={note} onChange={e => setNote(e.target.value)} placeholder="Egen anteckning, till exempel Underlag till Microsoft (valfritt)" /><Button disabled={!!working} onClick={() => archiveAction('wrapped_insight_save', { ...input(), note }, 'Rapporten är sparad som utkast.')}>{working === 'wrapped_insight_save' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}Spara som utkast</Button><p className="text-xs text-muted-foreground">Utkastet sparas med dagens siffror och ändras inte när nya besök kommer in.</p></div>}</div>}
      </div>
      <div className="space-y-4 lg:border-l lg:border-border lg:pl-8">
        <h3 className="text-lg font-semibold">Mejlunderlag <span className="text-sm font-normal text-muted-foreground">({selected.length} valda)</span></h3>
        <p className="text-sm text-muted-foreground">Ett kort mejl med de viktigaste insikterna och hela rapporten som bifogad fil. Du skickar det själv från ditt mejlprogram, mottagarna läggs som dold kopia.</p>
        <WrappedRecipientFilter recipients={recipients} group={group} onGroup={setGroup} shown={visible.length} shownSelected={visible.filter(r => selected.includes(r.email)).length} />
        <div><Button variant="ghost" size="sm" className="px-0" onClick={() => setSelected(s => visible.length > 0 && visible.every(r => s.includes(r.email)) ? s.filter(e => !visible.some(r => r.email === e)) : [...new Set([...s, ...visible.map(r => r.email)])])}>{visible.length > 0 && visible.every(r => selected.includes(r.email)) ? 'Avmarkera visade' : 'Välj visade'}</Button></div>
        <Input value={search} onChange={e => setSearch(e.target.value)} aria-label="Sök mottagare" placeholder="Sök företag eller kontakt" />
        <div className="max-h-72 divide-y divide-border overflow-y-auto">{visible.map(r => <label key={r.email} className="flex cursor-pointer items-start gap-3 py-3"><Checkbox aria-label={`Välj ${r.email}`} checked={selected.includes(r.email)} onCheckedChange={v => setSelected(s => v === true ? [...new Set([...s, r.email])] : s.filter(e => e !== r.email))} className="mt-1" /><span className="min-w-0"><span className="block text-sm font-medium">{r.name || r.company || r.email}</span><span className="block break-all text-xs text-muted-foreground">{r.email}</span><span className="block text-xs text-muted-foreground">{r.company} · {r.source}</span></span></label>)}{!visible.length && <p className="py-6 text-sm text-muted-foreground">Inga matchande kontakter.</p>}</div>
        <Button variant="outline" disabled={!result || !selected.length} onClick={() => { if (selected.length > DRAFT_MAX_RECIPIENTS) { toast.error(`Högst ${DRAFT_MAX_RECIPIENTS} mottagare per mejlunderlag. Dela upp utskicket med filtret.`); return; } if (result) downloadReport(emailDraft(result.mailHtml, result.title, selected, true, { filename: file, content: result.html }), 'd365-market-insight.eml', 'message/rfc822'); }}><Mail className="mr-2 h-4 w-4" />Hämta mejlunderlag</Button>
      </div>
    </div>
    <section aria-labelledby="insight-archive" className="space-y-3 border-t border-border pt-6">
      <h3 id="insight-archive" className="text-lg font-semibold">Sparade rapporter <span className="text-sm font-normal text-muted-foreground">({archive.length})</span></h3>
      <p className="max-w-3xl text-sm text-muted-foreground">Ett utkast kan öppnas, godkännas eller tas bort. En godkänd rapport är låst och ligger kvar som den godkändes.</p>
      {!archive.length && <p className="text-sm text-muted-foreground">Inga sparade rapporter ännu.</p>}
      <ul className="divide-y divide-border">{archive.map(r => <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
        <div className="min-w-0 text-sm"><p className="font-medium">{r.period_start} till {r.period_end} <span className={`ml-2 rounded-full px-2 py-0.5 text-xs ${r.status === 'approved' ? 'bg-accent text-accent-foreground' : 'bg-muted text-muted-foreground'}`}>{r.status === 'approved' ? 'Godkänd' : 'Utkast'}</span></p>
          <p className="text-xs text-muted-foreground">Sparad {r.created_at.slice(0, 10)}{r.approved_at ? `, godkänd ${r.approved_at.slice(0, 10)}` : ''} · {num(r.summary.pageviews || 0)} sidvisningar · {num(r.summary.visitors || 0)} besökaridentiteter{r.note ? ` · ${r.note}` : ''}</p></div>
        <div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" disabled={!!working} aria-label={`Öppna rapporten sparad ${r.created_at.slice(0, 10)}`} onClick={() => archiveAction('wrapped_insight_open', { id: r.id }, 'Den sparade rapporten visas nedan.')}><FolderOpen className="mr-2 h-4 w-4" />Öppna</Button>
          {r.status === 'draft' && <><Button size="sm" disabled={!!working} onClick={() => { if (window.confirm('Godkänna rapporten? En godkänd rapport kan inte ändras eller tas bort.')) void archiveAction('wrapped_insight_approve', { id: r.id }, 'Rapporten är godkänd.'); }}><CheckCircle2 className="mr-2 h-4 w-4" />Godkänn</Button>
            <Button size="sm" variant="ghost" disabled={!!working} onClick={() => { if (window.confirm('Ta bort utkastet?')) void archiveAction('wrapped_insight_delete', { id: r.id }, 'Utkastet är borttaget.'); }}><Trash2 className="mr-2 h-4 w-4" />Ta bort</Button></>}</div>
      </li>)}</ul>
    </section>
    {result && <iframe title="Market Insight förhandsvisning" sandbox="" srcDoc={result.html} className="h-[80vh] w-full rounded-md border border-border bg-background" />}
  </div>;
}
