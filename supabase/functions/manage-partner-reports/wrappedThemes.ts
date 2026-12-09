/** Wrapped themes: colours, a short season line and optional closing text. No imports, so the editor view can list the same themes. */
export interface WrappedTheme { id: string; label: string; when: string; header: string; accent: string; light: string; season?: string; greeting?: string; heading?: string; closing?: string }
export const WRAPPED_THEMES: WrappedTheme[] = [
  { id: 'standard', label: 'Standard', when: 'Tidlös, passar alltid', header: '#15363f', accent: '#0e7c86', light: '#d6ecef' },
  { id: 'vinter', label: 'Vinter', when: 'December till februari', header: '#14263d', accent: '#5b8fb9', light: '#d9e6f2', season: 'Vinter' },
  { id: 'var', label: 'Vår', when: 'Mars till maj', header: '#1f4a3a', accent: '#5f9e6b', light: '#dcefe0', season: 'Vår' },
  { id: 'sommar', label: 'Sommar', when: 'Juni till augusti', header: '#0f4c5c', accent: '#d9902a', light: '#e2f1f4', season: 'Sommar', greeting: 'Trevlig sommar' },
  { id: 'host', label: 'Höst', when: 'September till november', header: '#3b2a22', accent: '#c8642a', light: '#f1e2d6', season: 'Höst' },
  { id: 'lucia', label: 'Lucia', when: 'Runt 13 december', header: '#1a1f3a', accent: '#d9a93f', light: '#f4e7c6', season: 'Lucia', greeting: 'Glad Lucia' },
  { id: 'jul', label: 'Jul', when: 'December', header: '#5a1620', accent: '#b8923f', light: '#f3e3d0', season: 'Jul', greeting: 'God jul och gott nytt år' },
  { id: 'nyar', label: 'Nyår', when: 'Årsskiftet', header: '#101425', accent: '#c9a35a', light: '#ece2cc', season: 'Nytt år', greeting: 'Gott nytt år' },
  { id: 'avslut', label: 'Avslutning, sista rapporten', when: 'När en partner har sagt upp abonnemanget', header: '#1d2733', accent: '#0e7c86', light: '#d6e2ea', season: 'Tack för samarbetet', heading: 'SLUTRAPPORT',
    closing: 'Det här är er sista statistikrapport från d365.se. Tack för samarbetet och för förtroendet under tiden som gått. Ni är alltid välkomna tillbaka.' },
];
export const WRAPPED_THEME_IDS = WRAPPED_THEMES.map(t => t.id) as [string, ...string[]];
export const wrappedTheme = (id?: string): WrappedTheme => WRAPPED_THEMES.find(t => t.id === id) ?? WRAPPED_THEMES[0];
/** The theme that fits a date, as a suggestion only: the editor always chooses. */
export function suggestedTheme(date: string): string {
  const m = Number(date.slice(5, 7)), d = Number(date.slice(8, 10));
  if (m === 12) return d <= 13 ? 'lucia' : d <= 26 ? 'jul' : 'nyar';
  if (m === 1 && d <= 6) return 'nyar';
  return m <= 2 ? 'vinter' : m <= 5 ? 'var' : m <= 8 ? 'sommar' : 'host';
}
