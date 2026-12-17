import { fitHeadline, keepBrandsTogether, wrapLines, type Measure } from "@/lib/linkedinImage";
import { mfAnswers, mfNumberLabel, mfPath, mfSlugify, type MfStageQuestion } from "@/lib/miljonfragan";
import { LINKEDIN_SIZE } from "@/lib/linkedinImage";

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

function drawBrand(ctx: CanvasRenderingContext2D) {
  ctx.font = "800 60px Inter, Arial, sans-serif";
  ctx.fillStyle = "#FFFFFF";
  ctx.fillText("d365", 72, 112);
  const width = ctx.measureText("d365").width;
  ctx.fillStyle = "#F5A623";
  ctx.fillText(".", 72 + width, 112);
  ctx.font = "300 60px Inter, Arial, sans-serif";
  ctx.fillStyle = "#FFFFFF";
  ctx.fillText("se", 72 + width + 22, 112);
  ctx.fillStyle = "#F5A623";
  ctx.fillRect(72, 132, 940, 5);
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
    document.fonts.load("700 76px Inter").catch(() => undefined),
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
    [76, 68, 60, 54, 48, 42],
    5,
  );
  const lineHeight = Math.round(headline.size * 1.14);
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
