/** Wrapped themes: colours, a mood image (site-relative asset path from src/assets/wrapped, colours are the fallback when mail clients block images), a short season line and optional closing text. No imports, so the editor view can list the same themes. */
export interface WrappedTheme { id: string; label: string; when: string; header: string; accent: string; light: string; image: string; season?: string; greeting?: string; heading?: string; closing?: string }
export const WRAPPED_THEMES: WrappedTheme[] = [
  { id: 'standard', image: '/__l5e/assets-v1/a66a0cec-86b3-4987-9ac9-39173bd3b1a0/wrapped-standard.jpg', label: 'Standard', when: 'Tidlös, passar alltid', header: '#15363f', accent: '#0e7c86', light: '#d6ecef' },
  { id: 'vinter', image: '/__l5e/assets-v1/c3e68369-3526-4f09-af90-7464dce63162/wrapped-vinter.jpg', label: 'Vinter', when: 'December till februari', header: '#14263d', accent: '#5b8fb9', light: '#d9e6f2', season: 'Vinter' },
  { id: 'var', image: '/__l5e/assets-v1/226a42e8-d2d8-4e90-bbad-86cde04f4947/wrapped-var.jpg', label: 'Vår', when: 'Mars till maj', header: '#1f4a3a', accent: '#5f9e6b', light: '#dcefe0', season: 'Vår' },
  { id: 'sommar', image: '/__l5e/assets-v1/1d608ff7-f388-4fa4-9f10-9d44de89a2af/wrapped-sommar.jpg', label: 'Sommar', when: 'Juni till augusti', header: '#0f4c5c', accent: '#d9902a', light: '#e2f1f4', season: 'Sommar', greeting: 'Trevlig sommar' },
  { id: 'host', image: '/__l5e/assets-v1/10b2d277-376c-4096-b783-f8b59cd6d311/wrapped-host.jpg', label: 'Höst', when: 'September till november', header: '#3b2a22', accent: '#c8642a', light: '#f1e2d6', season: 'Höst' },
  { id: 'lucia', image: '/__l5e/assets-v1/f355aab4-ef78-44bd-8aaa-0475071cb1b6/wrapped-lucia.jpg', label: 'Lucia', when: 'Runt 13 december', header: '#1a1f3a', accent: '#d9a93f', light: '#f4e7c6', season: 'Lucia', greeting: 'Glad Lucia' },
  { id: 'jul', image: '/__l5e/assets-v1/8af89353-37fd-4e7c-85ed-ad669c88a480/wrapped-jul.jpg', label: 'Jul', when: 'December', header: '#5a1620', accent: '#b8923f', light: '#f3e3d0', season: 'Jul', greeting: 'God jul och gott nytt år' },
  { id: 'nyar', image: '/__l5e/assets-v1/9c4738f5-60bc-42f1-91f1-ecc5ada31a5e/wrapped-nyar.jpg', label: 'Nyår', when: 'Årsskiftet', header: '#101425', accent: '#c9a35a', light: '#ece2cc', season: 'Nytt år', greeting: 'Gott nytt år' },
  { id: 'avslut', image: '/__l5e/assets-v1/410d7d53-4042-4c45-aaa2-4aa224ff0f0c/wrapped-avslut.jpg', label: 'Avslutning, sista rapporten', when: 'När en partner har sagt upp abonnemanget', header: '#1d2733', accent: '#0e7c86', light: '#d6e2ea', season: 'Tack för samarbetet', heading: 'SLUTRAPPORT',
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
