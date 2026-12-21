import { balanceLastLine, fitHeadline, keepBrandsTogether, wrapLines, type Measure } from "@/lib/linkedinImage";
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

/** Måtten i den stående bilden: rutornas marginal, snedskurna spetsar och de textstorlekar som provas, störst först. */
export const MF_LI = {
  margin: 44,
  gap: 16,
  questionCut: 56,
  questionPadY: 28,
  questionSizes: [46, 42, 38, 34, 30],
  questionMaxLines: 5,
  answerCut: 34,
  answerPadY: 20,
  answerMinHeight: 84,
  answerSizes: [30, 28, 26, 24, 22],
  answerMaxLines: 3,
  /** Underkanten på de fyra svarsrutorna; under den står uppmaningen att rösta. */
  answersBottom: 1196,
};

export type MfMeasureAt = (size: number, weight: number) => Measure;

export interface MfLinkedInLayout {
  questionSize: number;
  questionLines: string[];
  questionBox: { y: number; height: number };
  answerSize: number;
  /** Bredden som diamanten och bokstaven tar före svarstexten. */
  answerPrefix: number;
  answers: { choice: string; lines: string[] }[];
  /** Två rader med två svar i varje; raden är lika hög som sitt längsta svar. */
  rows: { y: number; height: number }[];
  eyebrowY: number;
  /** False när frågan eller något svar inte ryms ens i minsta textstorleken. */
  fits: boolean;
}

/**
 * Räknar ut den stående bildens text: frågan med en mening per rad som på sajten, och de fyra svaren
 * i en gemensam textstorlek. Storleken krymper tills allt ryms, så att rutorna aldrig klipper text.
 */
export function mfLinkedInLayout(question: MfLinkedInQuestion, measureAt: MfMeasureAt, width = LINKEDIN_SIZE.width): MfLinkedInLayout {
  const L = MF_LI;
  const boxWidth = width - L.margin * 2;
  const questionWidth = boxWidth - (L.questionCut + 20) * 2;
  const sentences = keepBrandsTogether(question.question).split(/(?<=[.?!])\s+/).filter(Boolean);
  let questionSize = L.questionSizes[L.questionSizes.length - 1];
  let questionLines: string[] = [];
  let questionFits = false;
  for (const size of L.questionSizes) {
    const m = measureAt(size, 700);
    const lines = sentences.flatMap((sentence) => balanceLastLine(wrapLines(sentence, m, questionWidth), m, questionWidth));
    questionSize = size;
    questionLines = lines;
    // Hellre mindre text på fyra rader än stor text på fem; den femte raden är bara för den minsta storleken.
    const smallest = size === L.questionSizes[L.questionSizes.length - 1];
    questionFits = lines.length <= (smallest ? L.questionMaxLines : L.questionMaxLines - 1) && lines.every((line) => m(line) <= questionWidth);
    if (questionFits) break;
  }

  const columnWidth = (boxWidth - L.gap) / 2;
  const list = mfAnswers(question);
  let answerSize = L.answerSizes[L.answerSizes.length - 1];
  let answerPrefix = 0;
  let answers: { choice: string; lines: string[] }[] = [];
  let answersFit = false;
  for (const size of L.answerSizes) {
    const m = measureAt(size, 500);
    const prefix = Math.round(size * 2.3);
    const textWidth = columnWidth - (L.answerCut + 14) * 2 - prefix;
    const wrapped = list.map(({ choice, text }) => ({ choice, lines: wrapLines(text || "", m, textWidth) }));
    answerSize = size;
    answerPrefix = prefix;
    answers = wrapped;
    answersFit = wrapped.every(({ lines }) => lines.length <= L.answerMaxLines && lines.every((line) => m(line) <= textWidth));
    if (answersFit) break;
  }

  const answerLine = Math.round(answerSize * 1.25);
  const rowHeight = (a: number, b: number) =>
    Math.max(L.answerMinHeight, Math.max(answers[a].lines.length, answers[b].lines.length, 1) * answerLine + L.answerPadY * 2);
  const second = rowHeight(2, 3);
  const first = rowHeight(0, 1);
  const secondY = L.answersBottom - second;
  const firstY = secondY - L.gap - first;
  const questionHeight = Math.max(questionLines.length, 1) * Math.round(questionSize * 1.22) + L.questionPadY * 2;
  const questionY = firstY - 22 - questionHeight;
  return {
    questionSize,
    questionLines,
    questionBox: { y: questionY, height: questionHeight },
    answerSize,
    answerPrefix,
    answers,
    rows: [{ y: firstY, height: first }, { y: secondY, height: second }],
    eyebrowY: questionY - 26,
    fits: questionFits && answersFit,
  };
}

/** Alt-text till LinkedIn-bilden: samma fråga och svar som bilden visar, i klartext för skärmläsare. */
export function miljonfragaLinkedInAltText(question: MfLinkedInQuestion): string {
  const plain = (text: string) => text.replace(/\s+/g, " ").trim();
  const answers = mfAnswers(question);
  if (!plain(question.question) || answers.some((answer) => !plain(answer.text))) return "";
  const head = `Miljonfrågan ${mfNumberLabel(question.number)}`.trim();
  const photo = question.image_url ? " Thomas Laine i en tv-studio." : "";
  const list = answers.map((answer) => `${answer.choice}: ${plain(answer.text).replace(/[.]+$/, "")}.`).join(" ");
  return `${head} från d365.se.${photo} Frågan lyder: ${plain(question.question)} Fyra svarsalternativ. ${list} Rösta på d365.se.`;
}

const MF_INK = "#050C24";
const MF_AMBER = "#F5A623";
const MF_METAL = "#838FA5";
const MF_METAL_LIGHT = "#DEE5EE";

/** Sexkantig ruta som i studiovyn: djupblå yta, metallisk kant och en linje från spetsarna ut till bildens kanter. */
function drawHexBox(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, cut: number) {
  ctx.beginPath();
  ctx.moveTo(x + cut, y);
  ctx.lineTo(x + w - cut, y);
  ctx.lineTo(x + w, y + h / 2);
  ctx.lineTo(x + w - cut, y + h);
  ctx.lineTo(x + cut, y + h);
  ctx.lineTo(x, y + h / 2);
  ctx.closePath();
  const fill = ctx.createLinearGradient(0, y, 0, y + h);
  fill.addColorStop(0, "#12296E");
  fill.addColorStop(1, "#060B2D");
  ctx.fillStyle = fill;
  ctx.fill();
  const edge = ctx.createLinearGradient(0, y, 0, y + h);
  edge.addColorStop(0, MF_METAL_LIGHT);
  edge.addColorStop(0.48, MF_METAL);
  edge.addColorStop(1, MF_METAL_LIGHT);
  ctx.strokeStyle = edge;
  ctx.lineWidth = 3;
  ctx.lineJoin = "round";
  ctx.stroke();
}

/**
 * Miljonfrågans egen 4:5-mall: studiobilden överst och frågan med de fyra svaren i rutor under,
 * som i studiovyn på sajten. Text och rutor ritas från sparade uppgifter, så att bilden alltid följer frågan.
 */
export async function renderMiljonfragaLinkedIn(question: MfLinkedInQuestion): Promise<MfLinkedInImageResult> {
  const { width: W, height: H } = LINKEDIN_SIZE;
  const L = MF_LI;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Bilden kunde inte skapas");
  await Promise.all(["700 46px Inter", "500 30px Inter", "800 30px Inter", "400 24px Inter"].map((font) => document.fonts.load(font).catch(() => undefined)));
  const photo = question.image_url ? await loadImage(question.image_url) : null;
  const stack = "Inter, Arial, sans-serif";
  const layout = mfLinkedInLayout(question, (size, weight) => (text) => {
    ctx.font = `${weight} ${size}px ${stack}`;
    return ctx.measureText(text).width;
  });

  const background = ctx.createLinearGradient(0, 0, W, H);
  background.addColorStop(0, "#173B70");
  background.addColorStop(1, MF_INK);
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, W, H);
  // Fotot får ytan ovanför rutorna, så att ansiktet aldrig hamnar bakom frågan.
  const textTop = layout.eyebrowY - 30;
  const photoHeight = Math.min(H, textTop + 150);
  if (photo) {
    const crop = mfCoverRect(photo.width, photo.height, W, photoHeight, question.image_focus_x ?? 50, question.image_focus_y ?? 30);
    ctx.drawImage(photo, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, W, photoHeight);
  }
  const top = ctx.createLinearGradient(0, 0, 0, 220);
  top.addColorStop(0, "rgba(5,12,36,0.6)");
  top.addColorStop(1, "rgba(5,12,36,0)");
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, W, 220);
  const shade = ctx.createLinearGradient(0, textTop - 200, 0, photoHeight);
  shade.addColorStop(0, "rgba(5,12,36,0)");
  shade.addColorStop(0.55, "rgba(5,12,36,0.78)");
  shade.addColorStop(1, MF_INK);
  ctx.fillStyle = shade;
  ctx.fillRect(0, textTop - 200, W, photoHeight - (textTop - 200));
  ctx.fillStyle = MF_INK;
  ctx.fillRect(0, photoHeight, W, H - photoHeight);
  drawBrand(ctx, L.margin + 12, 104, 54, 150);

  const boxX = L.margin;
  const boxWidth = W - L.margin * 2;
  const spacing = (value: string) => {
    try { (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = value; } catch { /* äldre webbläsare */ }
  };
  ctx.textAlign = "center";
  ctx.font = `700 26px ${stack}`;
  ctx.fillStyle = MF_AMBER;
  spacing("2.5px");
  ctx.fillText(`MILJONFRÅGAN ${mfNumberLabel(question.number)}`.trim().toUpperCase(), W / 2, layout.eyebrowY);
  spacing("0px");

  // Linjerna dras först, så att rutorna ligger ovanpå dem.
  ctx.fillStyle = MF_METAL;
  [layout.questionBox, ...layout.rows].forEach((box) => ctx.fillRect(0, Math.round(box.y + box.height / 2) - 1, W, 2));

  drawHexBox(ctx, boxX, layout.questionBox.y, boxWidth, layout.questionBox.height, L.questionCut);
  const questionLine = Math.round(layout.questionSize * 1.22);
  ctx.font = `700 ${layout.questionSize}px ${stack}`;
  ctx.fillStyle = "#FFFFFF";
  ctx.textBaseline = "middle";
  layout.questionLines.forEach((line, index) => {
    ctx.fillText(line, W / 2, layout.questionBox.y + L.questionPadY + questionLine * (index + 0.5));
  });

  const columnWidth = (boxWidth - L.gap) / 2;
  const answerLine = Math.round(layout.answerSize * 1.25);
  ctx.textAlign = "left";
  layout.answers.forEach((answer, index) => {
    const row = layout.rows[Math.floor(index / 2)];
    const x = boxX + (index % 2) * (columnWidth + L.gap);
    drawHexBox(ctx, x, row.y, columnWidth, row.height, L.answerCut);
    const textX = x + L.answerCut + 14;
    const middle = row.y + row.height / 2;
    const lines = answer.lines.length ? answer.lines : [""];
    const firstLine = middle - ((lines.length - 1) * answerLine) / 2;
    ctx.font = `800 ${Math.round(layout.answerSize * 0.5)}px ${stack}`;
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText("\u25C6", textX, firstLine);
    ctx.font = `800 ${layout.answerSize}px ${stack}`;
    ctx.fillStyle = MF_AMBER;
    ctx.fillText(`${answer.choice}:`, textX + Math.round(layout.answerSize * 0.8), firstLine);
    ctx.font = `500 ${layout.answerSize}px ${stack}`;
    ctx.fillStyle = "#FFFFFF";
    lines.forEach((line, i) => ctx.fillText(line, textX + layout.answerPrefix, firstLine + i * answerLine));
  });

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = `700 32px ${stack}`;
  ctx.fillStyle = MF_AMBER;
  ctx.fillText("Rösta på d365.se", W / 2, 1262);
  ctx.font = `400 24px ${stack}`;
  ctx.fillStyle = "#B7C8DE";
  ctx.fillText("Se vad andra har svarat efter din röst", W / 2, 1304);
  ctx.textAlign = "left";

  const blob = await new Promise<Blob>((done, fail) => canvas.toBlob((value) => value ? done(value) : fail(new Error("Bilden kunde inte skapas")), "image/png"));
  return { blob, headlineFits: layout.fits };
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
