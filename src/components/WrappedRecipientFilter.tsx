import { RECIPIENT_GROUPS, type RecipientGroup } from '@/lib/wrappedReports';

/** Group buttons with counts for the report recipient lists; `shown` is what the current group and search leave. */
export default function WrappedRecipientFilter({ recipients, group, onGroup, shown, shownSelected }: { recipients: { group?: RecipientGroup }[]; group: RecipientGroup | 'all'; onGroup: (g: RecipientGroup | 'all') => void; shown: number; shownSelected: number }) {
  const options = [{ id: 'all' as const, label: 'Alla', count: recipients.length }, ...RECIPIENT_GROUPS.map(g => ({ ...g, count: recipients.filter(r => r.group === g.id).length }))];
  return <div className="space-y-2">
    <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrera mottagare">{options.map(o => <button key={o.id} type="button" aria-pressed={group === o.id} onClick={() => onGroup(o.id)} className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${group === o.id ? 'border-foreground bg-foreground text-background font-semibold' : 'border-input hover:border-foreground/40'}`}>{o.label} <span className="tabular-nums opacity-80">{o.count}</span></button>)}</div>
    <p className="text-sm text-muted-foreground" aria-live="polite">{shown} i aktuellt filter, {shownSelected} av dem valda.</p>
  </div>;
}
