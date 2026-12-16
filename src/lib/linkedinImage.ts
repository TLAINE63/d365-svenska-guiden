/**
 * LinkedIn-mall (1080 × 1350, 4:5) för Redaktionen. Fristående från sajtens bildhantering:
 * den läser bara bildbiblioteket och ritar bilden i webbläsaren. Inget sparas, laddas upp eller publiceras.
 * Reglerna (radbrytning, rubrikstorlek, utsnitt, filnamn) är rena funktioner så att de kan testas utan canvas.
 */
export const LINKEDIN_SIZE = { width: 1080, height: 1350 };
export const LINKEDIN_COLORS = { dark: "#15130F", orange: "#D64A1F", eyebrow: "#F08A63", white: "#FFFFFF", muted: "#D6D0C6", teal: "#49C5AD" };
export const LINKEDIN_LIMITS = { eyebrow: 40, headline: 110, sub: 160, footer: 60 };
/** Rubriken provas från störst till minst tills den ryms på högst HEADLINE_MAX_LINES rader. */
export const HEADLINE_SIZES = [84, 76, 68, 60, 54, 48];
export const HEADLINE_MAX_LINES = 4;

const BRANDS = /Microsoft Dynamics 365|Dynamics 365 (?:Finance & Supply Chain Management|Finance & Supply Chain|Customer Insights|Customer Service|Contact Center|Field Service|Sales|F&SCM)|Dynamics 365|Business Central/g;
/** Varumärkes- och produktnamn hålls ihop på en rad. */
export const keepBrandsTogether = (text: string) => text.replace(/\s+/g, " ").trim().replace(BRANDS, (m) => m.replace(/ /g, "\u00A0"));

export type Measure = (text: string) => number;
/** Bryter text i rader som ryms inom bredden. Ett ord som är bredare än raden får en egen rad. */
export function wrapLines(text: string, measure: Measure, maxWidth: number): string[] {
  const words = keepBrandsTogether(text).split(" ").filter(Boolean); const lines: string[] = []; let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (!line || measure(next) <= maxWidth) line = next; else { lines.push(line); line = w; }
  }
  if (line) lines.push(line);
  return lines;
}
/** Undviker ett ensamt ord på sista raden genom att flytta ned ett ord när det ryms. */
export function balanceLastLine(lines: string[], measure: Measure, maxWidth: number): string[] {
  if (lines.length < 2) return lines;
  const out = [...lines]; const last = out[out.length - 1]; const prev = out[out.length - 2].split(" ");
  if (last.includes(" ") || prev.length < 3) return out;
  const moved = `${prev[prev.length - 1]} ${last}`;
  if (measure(moved) > maxWidth) return out;
  out[out.length - 2] = prev.slice(0, -1).join(" "); out[out.length - 1] = moved;
  return out;
}
export interface FittedHeadline { size: number; lines: string[]; fits: boolean }
/** Största rubrikstorlek som ryms på tillåtet antal rader. `fits` är false när inte ens minsta storleken räcker. */
export function fitHeadline(text: string, measureAt: (size: number) => Measure, maxWidth: number, sizes = HEADLINE_SIZES, maxLines = HEADLINE_MAX_LINES): FittedHeadline {
  let result: FittedHeadline = { size: sizes[sizes.length - 1], lines: [], fits: false };
  for (const size of sizes) {
    const m = measureAt(size); const lines = balanceLastLine(wrapLines(text, m, maxWidth), m, maxWidth);
    const fits = lines.length <= maxLines && lines.every((l) => m(l) <= maxWidth);
    result = { size, lines, fits };
    if (fits) break;
  }
  return result;
}
/** Källrektangel som fyller målytan utan att förvränga bilden. focus 0–100 flyttar utsnittet längs den axel som har överskott. */
export function coverRect(sw: number, sh: number, dw: number, dh: number, focus = 50) {
  const s = Math.max(dw / sw, dh / sh); const w = dw / s, h = dh / s; const f = Math.min(100, Math.max(0, focus)) / 100;
  return { sx: (sw - w) * f, sy: (sh - h) * f, sw: w, sh: h };
}
export function linkedinFilename(headline: string) {
  const slug = headline.toLowerCase().replace(/[åä]/g, "a").replace(/ö/g, "o").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "");
  return `d365-linkedin-${slug || "bild"}.png`;
}

export interface LinkedInImageInput {
  imageUrl: string;
  /** Bibliotekets bilder har redan logotyp och etikett i nederkanten; den delen täcks av textfältet. */
  bakedOverlay?: boolean;
  focus: number;
  eyebrow: string; headline: string; sub: string; footer: string;
}
export interface LinkedInImageResult { blob: Blob; headlineFits: boolean }

const loadImage = (url: string) => new Promise<HTMLImageElement>((done, fail) => {
  const img = new Image(); img.onload = () => done(img); img.onerror = () => fail(new Error("Bilden kunde inte läsas in")); img.src = url;
});
async function loadFonts() {
  await Promise.all(["700 84px 'Playfair Display'", "400 32px Inter", "600 26px Inter"].map((f) => document.fonts.load(f).catch(() => undefined)));
}

/**
 * Logotypen ritas med samma mått, vikter och färger som public/d365-logo.svg. Punkten och "se" placeras efter
 * uppmätt textbredd, så att avståndet blir rätt även på datorer där logotypens typsnitt ersätts av ett annat.
 */
function drawLogo(ctx: CanvasRenderingContext2D, x: number, y: number, k: number) {
  const stack = "'Helvetica Neue', Helvetica, Arial, sans-serif"; const size = 67 * k; const base = y + 96 * k;
  ctx.fillStyle = LINKEDIN_COLORS.orange; ctx.beginPath(); ctx.roundRect(x + 28 * k, y + 19 * k, 8 * k, 121 * k, 4 * k); ctx.fill();
  let tx = x + 50 * k;
  ctx.font = `800 ${size}px ${stack}`; ctx.fillStyle = LINKEDIN_COLORS.white; ctx.fillText("d365", tx, base); tx += ctx.measureText("d365").width + 2 * k;
  ctx.fillStyle = LINKEDIN_COLORS.orange; ctx.fillText(".", tx, base); tx += ctx.measureText(".").width + 2 * k;
  ctx.font = `300 ${size}px ${stack}`; ctx.fillStyle = LINKEDIN_COLORS.white; ctx.fillText("se", tx, base);
}

/** Ritar bilden. Körs bara i webbläsaren. */
export async function renderLinkedInImage(input: LinkedInImageInput): Promise<LinkedInImageResult> {
  const { width: W, height: H } = LINKEDIN_SIZE; const C = LINKEDIN_COLORS; const X = 72, TW = W - X * 2;
  const [photo] = await Promise.all([loadImage(input.imageUrl), loadFonts()]);
  const canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("Bilden kunde inte skapas");
  ctx.fillStyle = C.dark; ctx.fillRect(0, 0, W, H); ctx.textBaseline = "alphabetic";

  // Text mäts först, nedifrån och upp, så att tonplattan kan börja precis ovanför texten.
  const at = (font: string): Measure => { return (t) => { ctx.font = font; return ctx.measureText(t).width; }; };
  const head = fitHeadline(input.headline, (size) => at(`700 ${size}px 'Playfair Display', Georgia, serif`), TW);
  const subFont = "400 32px Inter, sans-serif"; const sub = input.sub.trim() ? wrapLines(input.sub, at(subFont), TW).slice(0, 3) : [];
  const footer = input.footer.trim(); const eyebrow = input.eyebrow.trim().toUpperCase();
  const headLh = Math.round(head.size * 1.12), subLh = 44;
  let y = H - 76;
  const footerY = footer ? y : 0; if (footer) y -= 64;
  const subBottom = y; if (sub.length) y -= sub.length * subLh + 20;
  const headBottom = y; y -= head.lines.length * headLh;
  const eyebrowY = eyebrow ? y - 14 : 0; const textTop = eyebrow ? eyebrowY - 34 : y;

  // Foto: liggande bilder fyller övre delen, stående fyller hela ytan.
  const landscape = photo.width / photo.height > 1; const ph = landscape ? Math.round(H * 0.72) : H;
  const r = coverRect(photo.width, photo.height, W, ph, input.focus);
  ctx.drawImage(photo, r.sx, r.sy, r.sw, r.sh, 0, 0, W, ph);
  const solidFrom = Math.min(textTop - 30, input.bakedOverlay ? ph - Math.round(ph * 0.2) : H);
  const fadeFrom = Math.max(0, solidFrom - 300);
  const g = ctx.createLinearGradient(0, fadeFrom, 0, solidFrom);
  g.addColorStop(0, "rgba(21,19,15,0)"); g.addColorStop(0.55, "rgba(21,19,15,0.78)"); g.addColorStop(1, input.bakedOverlay ? C.dark : "rgba(21,19,15,0.94)");
  ctx.fillStyle = g; ctx.fillRect(0, fadeFrom, W, solidFrom - fadeFrom);
  ctx.fillStyle = input.bakedOverlay ? C.dark : "rgba(21,19,15,0.94)"; ctx.fillRect(0, solidFrom, W, H - solidFrom);
  const top = ctx.createLinearGradient(0, 0, 0, 240); top.addColorStop(0, "rgba(21,19,15,0.72)"); top.addColorStop(1, "rgba(21,19,15,0)");
  ctx.fillStyle = top; ctx.fillRect(0, 0, W, 240);

  // Orange toppbård och originallogotypen.
  ctx.fillStyle = C.orange; ctx.fillRect(0, 0, W, 10);
  drawLogo(ctx, X - 18, 34, 390 / 600);

  if (eyebrow) {
    ctx.fillStyle = C.orange; ctx.fillRect(X, eyebrowY - 10, 44, 4);
    ctx.font = "600 24px Inter, sans-serif"; ctx.fillStyle = C.eyebrow;
    try { (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = "2.4px"; } catch { /* äldre webbläsare */ }
    ctx.fillText(eyebrow, X + 60, eyebrowY);
    try { (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = "0px"; } catch { /* äldre webbläsare */ }
  }
  ctx.font = `700 ${head.size}px 'Playfair Display', Georgia, serif`; ctx.fillStyle = C.white;
  head.lines.forEach((l, i) => ctx.fillText(l, X, headBottom - (head.lines.length - 1 - i) * headLh - Math.round(head.size * 0.22)));
  if (sub.length) { ctx.font = subFont; ctx.fillStyle = C.muted; sub.forEach((l, i) => ctx.fillText(l, X, subBottom - (sub.length - 1 - i) * subLh - 10)); }
  if (footer) { ctx.font = "600 26px Inter, sans-serif"; ctx.fillStyle = C.teal; ctx.fillText(footer, X, footerY); }

  const blob = await new Promise<Blob>((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error("Bilden kunde inte skapas"))), "image/png"));
  return { blob, headlineFits: head.fits };
}
