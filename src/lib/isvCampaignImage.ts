import { categoryLabelSv } from '@/lib/isvCategoryLabels';

/**
 * Kampanjbild för ISV Presence (1200 × 630): produktens inledning i samma färger och typsnitt som
 * produktsidans premiumdesign, ritad i webbläsaren ur registrets uppgifter. Inget lagras och inga
 * kontaktuppgifter eller administrationselement finns med. Bilden märks alltid som exempel.
 */
export interface CampaignImageInput { vendor: string; product: string; category?: string; description?: string | null; apps: string[]; logoUrl?: string | null }
export const CAMPAIGN_IMAGE_SIZE = { width: 1200, height: 630 };
export const CAMPAIGN_IMAGE_LABEL = 'Exempel på er presentation med ISV Presence';
const FONT_HREF = 'https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&family=Sora:wght@400;500;600;700&display=swap';

async function fonts() {
  if (!document.querySelector(`link[href="${FONT_HREF}"]`)) {
    await new Promise<void>((done) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = FONT_HREF; l.onload = () => done(); l.onerror = () => done(); document.head.appendChild(l); });
  }
  await Promise.all(['600 60px Sora', '400 28px Manrope', '500 22px Manrope', '600 22px Manrope', '700 20px Manrope'].map((f) => document.fonts.load(f).catch(() => undefined)));
}
/** Färgerna läses från premiumdesignens egna stilregler så att bilden följer sidan. */
function palette() {
  const el = document.createElement('div'); el.className = 'isv-product-premium isv-product-opening isv-campaign-opening'; el.style.display = 'none'; document.body.appendChild(el);
  const cs = getComputedStyle(el); const v = (n: string, alpha?: number) => `hsl(${cs.getPropertyValue(n).trim()}${alpha == null ? '' : ` / ${alpha}`})`;
  const p = { bg: v('--background'), fg: v('--foreground'), muted: v('--muted-foreground'), border: v('--border'), accent: v('--accent'), primary: v('--primary'), primaryFg: v('--primary-foreground'), tile: v('--profile-logo-surface'), panel: v('--secondary') };
  el.remove(); return p;
}
function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((done) => { const img = new Image(); img.crossOrigin = 'anonymous'; img.onload = () => done(img); img.onerror = () => done(null); img.src = url; });
}
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, maxLines: number): string[] {
  // Varumärkesnamn hålls ihop på en rad.
  const words = text.replace(/\s+/g, ' ').trim().replace(/(Microsoft) (Dynamics) (365)|(Dynamics) (365)|(Business) (Central)/g, (m) => m.replace(/ /g, '\u00A0')).split(' '); const lines: string[] = []; let line = '';
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (ctx.measureText(next).width <= width || !line) line = next; else { lines.push(line); line = w; }
    if (lines.length === maxLines) break;
  }
  if (lines.length < maxLines && line) lines.push(line);
  const used = lines.join(' ').length;
  if (used < words.join(' ').length) { let last = lines[lines.length - 1]; while (last && ctx.measureText(`${last}…`).width > width) last = last.slice(0, -1); lines[lines.length - 1] = `${last.replace(/[\s,.;:–-]+$/, '')}…`; }
  return lines;
}
function rounded(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

export async function renderCampaignImage(input: CampaignImageInput): Promise<Blob> {
  await fonts();
  const { width: W, height: H } = CAMPAIGN_IMAGE_SIZE; const c = palette();
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('Canvas saknas');
  ctx.fillStyle = c.bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = c.primary; ctx.fillRect(0, H - 10, W, 10);
  const X = 72; ctx.textBaseline = 'alphabetic';

  // Överst: sammanhang till vänster, exempelmärkning till höger.
  ctx.font = '700 20px Manrope, sans-serif'; ctx.fillStyle = c.accent; ctx.fillText('D365.SE  ·  TILLÄGGSLÖSNINGAR', X, 82);
  ctx.font = '600 19px Manrope, sans-serif'; const lw = ctx.measureText(CAMPAIGN_IMAGE_LABEL).width + 36;
  rounded(ctx, W - X - lw, 52, lw, 44, 22); ctx.fillStyle = c.panel; ctx.fill(); ctx.strokeStyle = c.border; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = c.fg; ctx.fillText(CAMPAIGN_IMAGE_LABEL, W - X - lw + 18, 81);

  // Logotypruta: registrerad logotyp, annars leverantörens namn.
  const tile = { x: X, y: 138, w: 208, h: 138 };
  rounded(ctx, tile.x, tile.y, tile.w, tile.h, 10); ctx.fillStyle = c.tile; ctx.fill();
  const logo = input.logoUrl ? await loadImage(input.logoUrl) : null; let drawn = false;
  if (logo) { try { const s = Math.min((tile.w - 40) / logo.width, (tile.h - 36) / logo.height); const w = logo.width * s, h = logo.height * s; ctx.drawImage(logo, tile.x + (tile.w - w) / 2, tile.y + (tile.h - h) / 2, w, h); canvas.toDataURL(); drawn = true; } catch { drawn = false; } }
  if (!drawn) {
    if (logo) { rounded(ctx, tile.x, tile.y, tile.w, tile.h, 10); ctx.fillStyle = c.tile; ctx.fill(); }
    ctx.fillStyle = c.bg; ctx.textAlign = 'center'; let size = 28; let lines: string[] = [];
    do { ctx.font = `600 ${size}px Sora, sans-serif`; lines = wrap(ctx, input.vendor, tile.w - 32, 3); size -= 2; } while (size > 16 && lines.some((l) => ctx.measureText(l).width > tile.w - 32));
    const lh = (size + 2) * 1.25; lines.forEach((l, i) => ctx.fillText(l, tile.x + tile.w / 2, tile.y + tile.h / 2 - ((lines.length - 1) * lh) / 2 + i * lh + size / 3));
    ctx.textAlign = 'left';
  }

  // Leverantör, kategori och produktnamn.
  const tx = tile.x + tile.w + 36, tw = W - X - tx;
  ctx.font = '500 23px Manrope, sans-serif'; ctx.fillStyle = c.muted;
  ctx.fillText(wrap(ctx, [input.vendor, input.category ? categoryLabelSv(input.category) : ''].filter(Boolean).join(' · '), tw, 1)[0] ?? '', tx, 168);
  let size = 60; let name: string[] = [];
  do { ctx.font = `600 ${size}px Sora, sans-serif`; name = wrap(ctx, input.product, tw, 2); size -= 4; } while (size > 30 && (name.length > 1 && size > 40 || name.some((l) => l.endsWith('…'))));
  size += 4; ctx.font = `600 ${size}px Sora, sans-serif`; name = wrap(ctx, input.product, tw, 2); ctx.fillStyle = c.fg;
  const top = name.length === 1 ? 238 : 218; name.forEach((l, i) => ctx.fillText(l, tx, top + i * size * 1.12));

  // Beskrivning ur registret.
  let y = 334;
  if (input.description?.trim()) { ctx.font = '400 27px Manrope, sans-serif'; ctx.fillStyle = c.fg; for (const l of wrap(ctx, input.description, W - 2 * X, 3)) { ctx.fillText(l, X, y); y += 39; } }
  y = Math.max(y + 6, 388);

  // Dynamics 365-appar som rutor.
  ctx.font = '500 21px Manrope, sans-serif'; let px = X; const apps = input.apps.slice(0, 5);
  for (const app of apps) { const w = ctx.measureText(app).width + 32; if (px + w > W - X) break; rounded(ctx, px, y, w, 44, 6); ctx.strokeStyle = c.border; ctx.lineWidth = 1.5; ctx.stroke(); ctx.fillStyle = c.fg; ctx.fillText(app, px + 16, y + 29); px += w + 12; }

  // Knapp och avsändare.
  ctx.font = '600 23px Manrope, sans-serif'; const label = 'Utforska lösningen  →'; const bw = ctx.measureText(label).width + 56;
  rounded(ctx, X, 524, bw, 58, 8); ctx.fillStyle = c.primary; ctx.fill(); ctx.fillStyle = c.primaryFg; ctx.fillText(label, X + 28, 561);
  ctx.font = '600 24px Sora, sans-serif'; ctx.fillStyle = c.muted; ctx.textAlign = 'right'; ctx.fillText('d365.se', W - X, 561); ctx.textAlign = 'left';

  return await new Promise<Blob>((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error('Bilden kunde inte skapas'))), 'image/png'));
}
export const campaignImageFilename = (vendorSlug: string) => `isv-presence-${vendorSlug.replace(/[^a-z0-9-]+/gi, '-').toLowerCase()}.png`;
export function blobToDataUrl(blob: Blob): Promise<string> { return new Promise((done, fail) => { const r = new FileReader(); r.onload = () => done(String(r.result)); r.onerror = () => fail(r.error); r.readAsDataURL(blob); }); }
export function downloadBlob(blob: Blob, filename: string) { const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000); }
