import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Eye, Loader2, RefreshCw, Send, Upload } from 'lucide-react';
import { toast } from 'sonner';

type Figures = Record<string, number>;
type Row = { slug: string; name: string; businessCentral: boolean; d365: Figures; bc: Figures | null; shown: number };
type Overview = { start: string; end: string; min: number; site: string; importedAt: string | null; months: string[]; rows: Row[] };
type Invoke = (action: string, extra?: Record<string, unknown>) => Promise<any>;

const D365_COLUMNS: [string, string][] = [['profileViews', 'Profil'], ['listed', 'Listor'], ['matched', 'Matchning']];
const BC_COLUMNS: [string, string][] = [['profileViews', 'Profil'], ['listed', 'Lista'], ['cardViews', 'Kort']];
const selectClass = 'h-10 w-full rounded-md border border-input bg-background px-3 text-sm';

/** Every published partner on one screen, with the figures Wrapped shows and the ones the minimum hides. */
export default function RedaktionWrappedOverview({ invoke, theme, onPrepare }: { invoke: Invoke; theme: string; onPrepare: (slug: string, start: string, end: string) => void }) {
  const [period, setPeriod] = useState('thisyear');
  const [onlyBc, setOnlyBc] = useState(true);
  const [busy, setBusy] = useState('');
  const [preview, setPreview] = useState<{ title: string; html: string } | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const client = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);
  const range = period === 'thisyear' ? { period: 'custom', start: `${today.slice(0, 4)}-01-01`, end: today } : { period };
  const { data, isLoading, error } = useQuery<Overview>({ queryKey: ['wrapped-overview', period, today], queryFn: () => invoke('wrapped_partner_overview', range) });
  const rows = (data?.rows || []).filter(r => !onlyBc || r.businessCentral);

  async function open(row: Row) {
    if (!data) return;
    setBusy(row.slug);
    try {
      const result = await invoke('wrapped_preview', { kind: 'partner', partner_slug: row.slug, period: 'custom', start: data.start, end: data.end, intro: '', theme });
      setPreview({ title: result.report.title, html: result.html });
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Rapporten kunde inte skapas.'); } finally { setBusy(''); }
  }
  const done = (result: any) => toast.success(`${result.partners} partners inlästa, ${result.firstMonth} till ${result.lastMonth}.${result.skipped ? ` ${result.skipped} okända partners hoppades över.` : ''}`);
  async function sync() {
    setBusy('sync');
    try {
      done(await invoke('wrapped_bc_sync'));
      await client.invalidateQueries({ queryKey: ['wrapped-overview'] });
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Siffrorna kunde inte hämtas.'); } finally { setBusy(''); }
  }
  async function upload(chosen?: File) {
    if (!chosen) return;
    setBusy('upload');
    try {
      const result = await invoke('wrapped_bc_import', { csv: await chosen.text() });
      done(result);
      await client.invalidateQueries({ queryKey: ['wrapped-overview'] });
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Filen kunde inte läsas in.'); } finally { setBusy(''); if (file.current) file.current.value = ''; }
  }
  const cell = (value: number | undefined, key: string) => value === undefined
    ? <td key={key} className="px-3 py-2 text-right text-muted-foreground">–</td>
    : <td key={key} className={`px-3 py-2 text-right tabular-nums ${value >= (data?.min ?? 10) ? 'font-semibold' : 'text-muted-foreground line-through'}`} title={value >= (data?.min ?? 10) ? 'Visas i Wrapped' : 'Under gränsen, visas inte i Wrapped'}>{value.toLocaleString('sv-SE')}</td>;

  return <div className="space-y-5">
    <div className="grid gap-4 md:grid-cols-3 md:items-end">
      <div className="space-y-2"><Label htmlFor="overview-period">Period</Label><select id="overview-period" className={selectClass} value={period} onChange={e => setPeriod(e.target.value)}><option value="thisyear">I år, från {today.slice(0, 4)}-01-01</option><option value="year">Senaste tolv månaderna</option><option value="half">Senaste sex månaderna</option><option value="quarter">Senaste tre månaderna</option></select></div>
      <label className="flex min-h-10 items-center gap-2 text-sm"><Checkbox checked={onlyBc} onCheckedChange={v => setOnlyBc(v === true)} />{'Bara Business\u00A0Central-partners'}</label>
      <div className="md:text-right"><input ref={file} type="file" accept=".csv,text/csv" className="sr-only" aria-label="Partnerstatistik från businesscentral.se" onChange={e => void upload(e.target.files?.[0])} /><div className="flex flex-wrap gap-2 md:justify-end"><Button disabled={Boolean(busy)} onClick={() => void sync()}>{busy === 'sync' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}Hämta från businesscentral.se</Button><Button variant="outline" disabled={Boolean(busy)} onClick={() => file.current?.click()}>{busy === 'upload' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}Läs in fil</Button></div></div>
    </div>
    <p className="text-sm text-muted-foreground">
      {data ? <>Period {data.start} till {data.end}. Värden under {data.min} är överstrukna och visas inte i partnerns Wrapped. </> : null}
      {data?.importedAt ? <>Siffrorna från businesscentral.se lästes in {data.importedAt.slice(0, 10)} och täcker {data.months[0]} till {data.months[data.months.length - 1]}.</> : data ? <>Inga siffror från businesscentral.se är inlästa än. Hämta dem med knappen ovan, eller läs in filen partnerstatistik från businesscentral.se:s Redaktion.</> : null}
    </p>
    {isLoading && <div className="flex items-center gap-2 py-8 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" />Räknar fram partnernas siffror…</div>}
    {error && <p className="py-6 text-sm text-destructive">{error instanceof Error ? error.message : 'Översikten kunde inte hämtas.'}</p>}
    {data && <div className="overflow-x-auto rounded-md border border-border">
      <table className="w-full min-w-[760px] text-sm">
        <thead className="bg-muted text-left">
          <tr><th rowSpan={2} className="px-3 py-2 align-bottom">Partner</th><th colSpan={3} className="border-l border-border px-3 py-2 text-center">d365.se</th><th colSpan={3} className="border-l border-border px-3 py-2 text-center">businesscentral.se</th><th rowSpan={2} className="border-l border-border px-3 py-2 text-right align-bottom">Värden i Wrapped</th><th rowSpan={2} className="px-3 py-2"><span className="sr-only">Åtgärder</span></th></tr>
          <tr>{D365_COLUMNS.map(([k, l], i) => <th key={`d-${k}`} className={`px-3 py-2 text-right font-medium ${i === 0 ? 'border-l border-border' : ''}`}>{l}</th>)}{BC_COLUMNS.map(([k, l], i) => <th key={`b-${k}`} className={`px-3 py-2 text-right font-medium ${i === 0 ? 'border-l border-border' : ''}`}>{l}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map(r => <tr key={r.slug}>
            <th scope="row" className="px-3 py-2 text-left font-medium">{r.name}</th>
            {D365_COLUMNS.map(([k]) => cell(r.d365[k], `d-${k}`))}
            {BC_COLUMNS.map(([k]) => cell(r.bc?.[k], `b-${k}`))}
            <td className="px-3 py-2 text-right tabular-nums">{r.shown}</td>
            <td className="px-3 py-2"><div className="flex justify-end gap-1"><Button variant="ghost" size="sm" disabled={Boolean(busy)} aria-label={`Förhandsgranska Wrapped för ${r.name}`} onClick={() => void open(r)}>{busy === r.slug ? <Loader2 className="h-4 w-4 animate-spin" /> : <Eye className="h-4 w-4" />}</Button><Button variant="ghost" size="sm" aria-label={`Förbered utskick till ${r.name}`} onClick={() => onPrepare(r.slug, data.start, data.end)}><Send className="h-4 w-4" /></Button></div></td>
          </tr>)}
          {!rows.length && <tr><td colSpan={9} className="px-3 py-8 text-center text-muted-foreground">Inga publicerade partners matchar urvalet.</td></tr>}
        </tbody>
      </table>
    </div>}
    <Dialog open={Boolean(preview)} onOpenChange={v => { if (!v) setPreview(null); }}><DialogContent className="max-w-3xl"><DialogHeader><DialogTitle>{preview?.title || 'Rapport'}</DialogTitle></DialogHeader><iframe title="Wrapped förhandsgranskning" sandbox="" srcDoc={preview?.html} className="h-[65vh] w-full rounded-md border border-border bg-background" /></DialogContent></Dialog>
  </div>;
}
