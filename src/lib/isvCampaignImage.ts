import { categoryLabelSv } from '@/lib/isvCategoryLabels';
import { isvCampaignTheme } from '@/lib/isvBrand';
import { PB_ACCENT_SPLIT, PB_FOREGROUND, PB_LINE_MIX, PB_SOFT_MIX, mixHex } from '@/components/partner-brand/brandVars';
import type { IsvBrandTheme } from '@/data/isvBrandThemes';

/**
 * Kampanjbild för ISV Presence (1200 × 630): produktens Presence-inledning med leverantörens godkända tema
 * eller mörkblått med illustrationsbild (isvCampaignTheme), samma som erbjudandesidan, ritad i webbläsaren ur registrets uppgifter. Inget lagras och inga
 * kontaktuppgifter eller administrationselement finns med. Bilden märks alltid som exempel.
 */
export interface CampaignImageInput { vendor: string; vendorSlug?: string | null; theme?: IsvBrandTheme; product: string; category?: string; description?: string | null; apps: string[]; logoUrl?: string | null }
export const CAMPAIGN_IMAGE_SIZE = { width: 1200, height: 630 };
export const CAMPAIGN_IMAGE_LABEL = 'Exempel på er presentation med ISV Presence';
const FONT_HREF = 'https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&family=Sora:wght@400;500;600;700&display=swap';

async function fonts() {
  if (!document.querySelector(`link[href="${FONT_HREF}"]`)) {
    await new Promise<void>((done) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = FONT_HREF; l.onload = () => done(); l.onerror = () => done(); document.head.appendChild(l); });
  }
  await Promise.all(['600 60px Sora', '400 28px Manrope', '500 22px Manrope', '600 22px Manrope', '700 20px Manrope'].map((f) => document.fonts.load(f).catch(() => undefined)));
}
/** Huvudknappens färger läses från sajtens egna stilregler, så knappen behåller d365.se:s färg. */
function buttonColors() {
  const cs = getComputedStyle(document.documentElement); const v = (n: string) => `hsl(${cs.getPropertyValue(n).trim()})`;
  return { primary: v('--primary'), primaryFg: v('--primary-foreground') };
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
  const { width: W, height: H } = CAMPAIGN_IMAGE_SIZE;
  const theme = input.theme ?? isvCampaignTheme({ vendorSlug: input.vendorSlug, category: input.category });
  const { colors } = theme; const bg = colors.background; const fg = PB_FOREGROUND[colors.tone];
  const soft = mixHex(fg, bg, PB_SOFT_MIX), line = mixHex(fg, bg, PB_LINE_MIX); const btn = buttonColors();
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('Canvas saknas');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

  // Illustrationsbilden till höger, tonad mot bakgrunden som i produktsidans inledning.
  const IW = Math.round(W * 0.46), IX = W - IW;
  const photo = await loadImage(theme.image.url);
  if (photo) {
    const [px, py] = (theme.image.position ?? '50% 50%').split(' ').map((v) => (parseFloat(v) || 50) / 100);
    const s = Math.max(IW / photo.width, H / photo.height); const sw = IW / s, sh = H / s;
    ctx.drawImage(photo, (photo.width - sw) * px, (photo.height - sh) * (py ?? 0.5), sw, sh, IX, 0, IW, H);
    const g = ctx.createLinearGradient(IX, 0, W, 0);
    g.addColorStop(0, bg); g.addColorStop(0.26, `${bg}99`); g.addColorStop(0.62, `${bg}1f`); g.addColorStop(1, `${bg}00`);
    ctx.fillStyle = g; ctx.fillRect(IX, 0, IW, H);
    ctx.font = '500 15px Manrope, sans-serif'; const tag = 'Illustrationsbild'; const tw0 = ctx.measureText(tag).width + 16;
    rounded(ctx, W - 16 - tw0, H - 42, tw0, 26, 4); ctx.fillStyle = 'rgba(15, 23, 42, 0.6)'; ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.fillText(tag, W - 8 - tw0, H - 24);
  }
  // Toppstreck i primär- och sekundärfärg, som Premiumpartnernas inledning.
  ctx.fillStyle = colors.primary; ctx.fillRect(0, 0, W * PB_ACCENT_SPLIT / 100, 8);
  ctx.fillStyle = colors.secondary; ctx.fillRect(W * PB_ACCENT_SPLIT / 100, 0, W, 8);

  const X = 64, TW = IX - X + 40; ctx.textBaseline = 'alphabetic';
  // Exempelmärkning överst.
  ctx.font = '600 18px Manrope, sans-serif'; const lw = ctx.measureText(CAMPAIGN_IMAGE_LABEL).width + 32;
  rounded(ctx, X, 44, lw, 40, 20); ctx.fillStyle = mixHex(fg, bg, 12); ctx.fill(); ctx.strokeStyle = line; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = fg; ctx.fillText(CAMPAIGN_IMAGE_LABEL, X + 16, 70);

  // Logotyp (bara registrerad) bredvid leverantör, kategori och produktnamn.
  let tx = X; const logo = input.logoUrl ? await loadImage(input.logoUrl) : null;
  if (logo) {
    try {
      const th = 84, s = Math.min(150 / logo.width, (th - 18) / logo.height), w = logo.width * s, h = logo.height * s, bw = Math.max(th, w + 20);
      rounded(ctx, X, 120, bw, th, 8); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.drawImage(logo, X + (bw - w) / 2, 120 + (th - h) / 2, w, h); canvas.toDataURL(); tx = X + bw + 22;
    } catch { tx = X; }
  }
  const nameW = TW - (tx - X);
  ctx.font = '500 20px Manrope, sans-serif'; ctx.fillStyle = soft;
  ctx.fillText(wrap(ctx, [input.vendor, input.category ? categoryLabelSv(input.category) : ''].filter(Boolean).join(' · '), nameW, 1)[0] ?? '', tx, 140);
  let size = 56; let name: string[] = [];
  do { ctx.font = `600 ${size}px Sora, sans-serif`; name = wrap(ctx, input.product, nameW, 2); size -= 4; } while (size > 30 && (name.length > 1 && size > 40 || name.some((l) => l.endsWith('…'))));
  size += 4; ctx.font = `600 ${size}px Sora, sans-serif`; name = wrap(ctx, input.product, nameW, 2); ctx.fillStyle = fg;
  name.forEach((l, i) => ctx.fillText(l, tx, 194 + i * size * 1.1));
  let y = 194 + (name.length - 1) * size * 1.1 + 56;

  // Beskrivning ur registret.
  if (input.description?.trim()) { ctx.font = '400 24px Manrope, sans-serif'; ctx.fillStyle = soft; for (const l of wrap(ctx, input.description, TW, 3)) { ctx.fillText(l, X, y); y += 34; } }
  y = Math.max(y + 8, 360);

  // Dynamics 365-appar som piller.
  ctx.font = '500 18px Manrope, sans-serif'; let px = X;
  for (const app of input.apps.slice(0, 5)) { const w = ctx.measureText(app).width + 28; if (px + w > X + TW) break; rounded(ctx, px, y, w, 38, 19); ctx.strokeStyle = line; ctx.lineWidth = 1.5; ctx.stroke(); ctx.fillStyle = fg; ctx.fillText(app, px + 14, y + 25); px += w + 10; }

  // Knapp i d365.se:s färg och avsändare.
  ctx.font = '600 22px Manrope, sans-serif'; const label = 'Utforska lösningen  →'; const bw = ctx.measureText(label).width + 52;
  rounded(ctx, X, 528, bw, 56, 8); ctx.fillStyle = btn.primary; ctx.fill(); ctx.fillStyle = btn.primaryFg; ctx.fillText(label, X + 26, 564);
  ctx.font = '600 22px Sora, sans-serif'; ctx.fillStyle = soft; ctx.fillText('d365.se', X + bw + 28, 564);

  return await new Promise<Blob>((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error('Bilden kunde inte skapas'))), 'image/png'));
}
export const campaignImageFilename = (vendorSlug: string) => `isv-presence-${vendorSlug.replace(/[^a-z0-9-]+/gi, '-').toLowerCase()}.png`;
export function blobToDataUrl(blob: Blob): Promise<string> { return new Promise((done, fail) => { const r = new FileReader(); r.onload = () => done(String(r.result)); r.onerror = () => fail(r.error); r.readAsDataURL(blob); }); }
export function downloadBlob(blob: Blob, filename: string) { const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000); }
