import { fitHeadline, keepBrandsTogether, wrapLines, type Measure } from "@/lib/linkedinImage";
import { mfAnswers, mfNumberLabel, mfPath, mfSlugify, type MfStageQuestion } from "@/lib/miljonfragan";
import { LINKEDIN_SIZE } from "@/lib/linkedinImage";
import { MF_OG_SIZE, MF_OG_TYPE } from "@/lib/miljonfragaOg";

export { MF_OG_SIZE, MF_OG_TYPE };

export interface MfLinkedInQuestion extends MfStageQuestion {
  slug: string;
}

/** Textförslag utan AI: bara frågan, de fyra svaren och frågans permanenta adress. */
export function miljonfragaLinkedInText(question: MfLinkedInQuestion): string {
  if (!question.question.trim() || mfAnswers(question).some((answer) => !answer.text.trim())) return "";
  const answers = mfAnswers(question).map((answer) => `${answer.choice}. ${keepBrandsTogether(answer.text)}`).join("\n");
  return `${keepBrandsTogether(question.question)}\n\nFyra alternativ. Vilket skulle du välja?\n\n${answers}\n\nRösta på d365.se och se hur andra har svarat:\nhttps://d365.se${mfPath(question.slug || mfSlugify(question.question))}\n\n#Dynamics365 #Miljonfrågan`;
}

export function miljonfragaLinkedInFilename(question: Pick<MfLinkedInQuestion, "number" | "slug" | "question">, extension: "png" | "txt" = "png") {
  const number = question.number ? String(question.number).padStart(3, "0") : "000";
  const slug = question.slug || mfSlugify(question.question) || "fraga";
  return `d365-miljonfragan-${number}-${slug}.${extension}`;
}

export interface MfLinkedInImageResult { blob: Blob; headlineFits: boolean }

const loadImage = (url: string) => new Promise<HTMLImageElement>((done, fail) => {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => done(img);
  img.onerror = () => fail(new Error("Grundbilden kunde inte läsas in"));
  img.src = url;
});

/** Utsnitt som fyller ytan utan att förvränga bilden, med separat fokus i sid- och höjdled. */
export function mfCoverRect(sw: number, sh: number, dw: number, dh: number, focusX = 50, focusY = 30) {
  const scale = Math.max(dw / sw, dh / sh);
  const width = dw / scale;
  const height = dh / scale;
  return {
    sx: (sw - width) * Math.min(100, Math.max(0, focusX)) / 100,
    sy: (sh - height) * Math.min(100, Math.max(0, focusY)) / 100,
    sw: width,
    sh: height,
  };
}

/** Avsändaren d365.se med gul linje under. Standardmåtten är 4:5-mallens; länkbilden anger egna. */
function drawBrand(ctx: CanvasRenderingContext2D, x = 72, y = 112, size = 60, rule = 940) {
  const k = size / 60;
  ctx.font = `800 ${size}px Inter, Arial, sans-serif`;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillText("d365", x, y);
  const width = ctx.measureText("d365").width;
  ctx.fillStyle = "#F5A623";
  ctx.fillText(".", x + width, y);
  ctx.font = `300 ${size}px Inter, Arial, sans-serif`;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillText("se", x + width + 22 * k, y);
  ctx.fillStyle = "#F5A623";
  ctx.fillRect(x, y + 20 * k, rule, Math.max(3, Math.round(5 * k)));
}

/** Miljonfrågans egen 4:5-mall. Den ritar frågan som riktig text ovanpå den valda studiobilden. */
export async function renderMiljonfragaLinkedIn(question: MfLinkedInQuestion): Promise<MfLinkedInImageResult> {
  const { width: W, height: H } = LINKEDIN_SIZE;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Bilden kunde inte skapas");
  await Promise.all([
    document.fonts.load("700 60px Inter").catch(() => undefined),
    document.fonts.load("400 32px Inter").catch(() => undefined),
  ]);
  const photo = question.image_url ? await loadImage(question.image_url) : null;

  const background = ctx.createLinearGradient(0, 0, W, H);
  background.addColorStop(0, "#173B70");
  background.addColorStop(1, "#050C24");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, W, H);
  if (photo) {
    const crop = mfCoverRect(photo.width, photo.height, W, H, question.image_focus_x ?? 50, question.image_focus_y ?? 30);
    ctx.drawImage(photo, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, W, H);
  }
  const shade = ctx.createLinearGradient(0, 0, 0, H);
  shade.addColorStop(0, "rgba(5,12,36,0.22)");
  shade.addColorStop(0.28, "rgba(5,12,36,0.30)");
  shade.addColorStop(0.52, "rgba(5,12,36,0.90)");
  shade.addColorStop(1, "#050C24");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);
  drawBrand(ctx);

  const X = 72;
  const TW = W - X * 2;
  const at = (font: string): Measure => (text) => {
    ctx.font = font;
    return ctx.measureText(text).width;
  };
  const headline = fitHeadline(
    question.question,
    (size) => at(`700 ${size}px Inter, Arial, sans-serif`),
    TW,
    [60, 54, 48, 42],
    5,
  );
  const lineHeight = Math.round(headline.size * 1.22);
  const headlineBottom = 960;
  const eyebrow = `MILJONFRÅGAN ${mfNumberLabel(question.number)}`.trim().toUpperCase();
  ctx.font = "700 25px Inter, Arial, sans-serif";
  ctx.fillStyle = "#F5A623";
  try { (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = "2.5px"; } catch { /* äldre webbläsare */ }
  ctx.fillText(keepBrandsTogether(eyebrow), X, headlineBottom - headline.lines.length * lineHeight - 58);
  try { (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = "0px"; } catch { /* äldre webbläsare */ }

  ctx.font = `700 ${headline.size}px Inter, Arial, sans-serif`;
  ctx.fillStyle = "#FFFFFF";
  headline.lines.forEach((line, index) => {
    ctx.fillText(line, X, headlineBottom - (headline.lines.length - 1 - index) * lineHeight);
  });

  const sub = "Fyra alternativ. Vad skulle du välja?";
  ctx.font = "400 34px Inter, Arial, sans-serif";
  ctx.fillStyle = "#DCE8F7";
  wrapLines(sub, at("400 34px Inter, Arial, sans-serif"), TW).slice(0, 2).forEach((line, index) => {
    ctx.fillText(line, X, 1050 + index * 46);
  });
  ctx.font = "700 30px Inter, Arial, sans-serif";
  ctx.fillStyle = "#F5A623";
  ctx.fillText("Rösta på d365.se", X, 1215);
  ctx.font = "400 24px Inter, Arial, sans-serif";
  ctx.fillStyle = "#B7C8DE";
  ctx.fillText("Se vad andra har svarat efter din röst", X, 1260);

  const blob = await new Promise<Blob>((done, fail) => canvas.toBlob((value) => value ? done(value) : fail(new Error("Bilden kunde inte skapas")), "image/png"));
  return { blob, headlineFits: headline.fits };
}

/** Länkbilden som LinkedIn visar när frågans adress delas (Open Graph). */
/** Frågans högsta tillåtna höjd i länkbilden; antalet rader följer av textstorleken. */
const OG_HEADLINE_HEIGHT = 272;
const OG_HEADLINE_SIZES = [46, 42, 38, 34, 30];

export const miljonfragaUrl = (question: Pick<MfLinkedInQuestion, "slug" | "question">) =>
  `https://d365.se${mfPath(question.slug || mfSlugify(question.question))}`;

/** LinkedIns eget verktyg som visar, och läser om, förhandsvisningen för en adress. */
export const miljonfragaInspectorUrl = (question: Pick<MfLinkedInQuestion, "slug" | "question">) =>
  `https://www.linkedin.com/post-inspector/inspect/${encodeURIComponent(miljonfragaUrl(question))}`;

/** Publiceringstexten med frågans adress. Länken läggs till sist när redaktören har tagit bort den. */
export function miljonfragaPublishText(text: string, question: Pick<MfLinkedInQuestion, "slug" | "question">): string {
  const body = text.trim();
  const url = miljonfragaUrl(question);
  if (!body) return url;
  return body.includes(url) || body.includes(url.replace(/\/$/, "")) ? body : `${body}\n\n${url}`;
}

export function miljonfragaOgFilename(question: Pick<MfLinkedInQuestion, "number" | "slug" | "question">) {
  return miljonfragaLinkedInFilename(question, "png").replace(/\.png$/, "-lank.jpg");
}

/**
 * Länkbilden 1200 × 627: frågan till vänster, Thomas till höger, d365.se som avsändare, löpnummer och
 * uppmaningen att rösta. Inga svarsalternativ, så att bilden lockar till klick i stället för att ersätta sidan.
 */
export async function renderMiljonfragaOgImage(question: MfLinkedInQuestion): Promise<MfLinkedInImageResult> {
  const { width: W, height: H } = MF_OG_SIZE;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Bilden kunde inte skapas");
  await Promise.all([
    document.fonts.load("700 46px Inter").catch(() => undefined),
    document.fonts.load("400 22px Inter").catch(() => undefined),
  ]);
  const photo = question.image_url ? await loadImage(question.image_url) : null;

  const background = ctx.createLinearGradient(0, 0, W, H);
  background.addColorStop(0, "#173B70");
  background.addColorStop(1, "#050C24");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, W, H);

  const PX = 540;
  if (photo) {
    const crop = mfCoverRect(photo.width, photo.height, W - PX, H, question.image_focus_x ?? 50, question.image_focus_y ?? 30);
    ctx.drawImage(photo, crop.sx, crop.sy, crop.sw, crop.sh, PX, 0, W - PX, H);
  }
  // Texten står på helt mörk yta; den mörka panelen tonas ut över fotot så att ansiktet till höger är orört.
  const panel = document.createElement("canvas");
  panel.width = W;
  panel.height = H;
  const pctx = panel.getContext("2d");
  if (pctx) {
    const tone = pctx.createLinearGradient(0, 0, 0, H);
    tone.addColorStop(0, "#12306B");
    tone.addColorStop(1, "#050C24");
    pctx.fillStyle = tone;
    pctx.fillRect(0, 0, W, H);
    pctx.globalCompositeOperation = "destination-in";
    const mask = pctx.createLinearGradient(0, 0, W, 0);
    mask.addColorStop(0, "rgba(0,0,0,1)");
    mask.addColorStop((PX + 100) / W, "rgba(0,0,0,1)");
    mask.addColorStop((PX + 400) / W, "rgba(0,0,0,0)");
    pctx.fillStyle = mask;
    pctx.fillRect(0, 0, W, H);
    ctx.drawImage(panel, 0, 0);
  }
  const floor = ctx.createLinearGradient(0, H * 0.6, 0, H);
  floor.addColorStop(0, "rgba(5,12,36,0)");
  floor.addColorStop(1, "rgba(5,12,36,0.75)");
  ctx.fillStyle = floor;
  ctx.fillRect(PX, 0, W - PX, H);

  const X = 64;
  const TW = 570;
  drawBrand(ctx, X, 92, 46, 150);
  const at = (font: string): Measure => (text) => {
    ctx.font = font;
    return ctx.measureText(text).width;
  };
  const eyebrow = `MILJONFRÅGAN ${mfNumberLabel(question.number)}`.trim().toUpperCase();
  ctx.font = "700 22px Inter, Arial, sans-serif";
  ctx.fillStyle = "#F5A623";
  try { (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = "2.5px"; } catch { /* äldre webbläsare */ }
  ctx.fillText(eyebrow, X, 176);
  try { (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = "0px"; } catch { /* äldre webbläsare */ }

  let headline = fitHeadline(question.question, (size) => at(`700 ${size}px Inter, Arial, sans-serif`), TW, [OG_HEADLINE_SIZES[0]], 4);
  for (const size of OG_HEADLINE_SIZES) {
    headline = fitHeadline(question.question, (s) => at(`700 ${s}px Inter, Arial, sans-serif`), TW, [size], Math.floor(OG_HEADLINE_HEIGHT / (size * 1.22)));
    if (headline.fits) break;
  }
  const lineHeight = Math.round(headline.size * 1.22);
  ctx.font = `700 ${headline.size}px Inter, Arial, sans-serif`;
  ctx.fillStyle = "#FFFFFF";
  headline.lines.forEach((line, index) => ctx.fillText(line, X, 196 + headline.size + index * lineHeight));

  ctx.font = "700 30px Inter, Arial, sans-serif";
  ctx.fillStyle = "#F5A623";
  ctx.fillText("Rösta på d365.se", X, 548);
  ctx.font = "400 21px Inter, Arial, sans-serif";
  ctx.fillStyle = "#B7C8DE";
  ctx.fillText("Se vad andra har svarat efter din röst", X, 584);

  const blob = await new Promise<Blob>((done, fail) => canvas.toBlob((value) => value ? done(value) : fail(new Error("Bilden kunde inte skapas")), MF_OG_TYPE, 0.9));
  return { blob, headlineFits: headline.fits };
}
