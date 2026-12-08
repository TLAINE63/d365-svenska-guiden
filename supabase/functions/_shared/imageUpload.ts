// Gemensam kontroll av uppladdade bilder. Den uppgivna filtypen litas aldrig på:
// innehållet måste vara just den bildtypen, hel och inom storleksgränsen.
// Tillåtna format: PNG, JPEG, WebP, GIF (bara där anroparen tillåter det) och SVG (bara logotyper, strikt kontroll).

export type ImageKind = "png" | "jpg" | "webp" | "gif" | "svg";
export const IMAGE_MIME: Record<ImageKind, string> = {
  png: "image/png", jpg: "image/jpeg", webp: "image/webp", gif: "image/gif", svg: "image/svg+xml",
};
const KIND_BY_MIME: Record<string, ImageKind> = {
  "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif", "image/svg+xml": "svg",
};

const starts = (b: Uint8Array, ...sig: number[]) => b.length >= sig.length && sig.every((v, k) => b[k] === v);
const ascii = (b: Uint8Array, from: number, text: string) => b.length >= from + text.length && [...text].every((ch, k) => b[from + k] === ch.charCodeAt(0));
const u32be = (b: Uint8Array, at: number) => ((b[at] << 24) | (b[at + 1] << 16) | (b[at + 2] << 8) | b[at + 3]) >>> 0;
const u32le = (b: Uint8Array, at: number) => ((b[at + 3] << 24) | (b[at + 2] << 16) | (b[at + 1] << 8) | b[at]) >>> 0;

/** Rasterformatet enligt filens egna bytes, eller null. Kräver även att filen är hel (rätt början, längd och slut). */
export function sniffRaster(b: Uint8Array): Exclude<ImageKind, "svg"> | null {
  if (starts(b, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) {
    // Första blocket ska vara IHDR (13 byte) med rimliga mått, sista blocket IEND.
    if (b.length < 45 || u32be(b, 8) !== 13 || !ascii(b, 12, "IHDR")) return null;
    const w = u32be(b, 16), h = u32be(b, 20);
    if (!w || !h || w > 20000 || h > 20000) return null;
    return ascii(b, b.length - 8, "IEND") ? "png" : null;
  }
  if (starts(b, 0xff, 0xd8, 0xff)) {
    // Slutmarkören FFD9 ska finnas i slutet (vissa kameror lägger några byte efter den).
    for (let i = b.length - 2; i >= Math.max(3, b.length - 4098); i--) if (b[i] === 0xff && b[i + 1] === 0xd9) return "jpg";
    return null;
  }
  if (ascii(b, 0, "RIFF") && ascii(b, 8, "WEBP")) {
    if (b.length < 20 || !(ascii(b, 12, "VP8 ") || ascii(b, 12, "VP8L") || ascii(b, 12, "VP8X"))) return null;
    const declared = u32le(b, 4) + 8;
    return declared === b.length || declared + 1 === b.length ? "webp" : null;
  }
  if (ascii(b, 0, "GIF87a") || ascii(b, 0, "GIF89a")) return b.length >= 14 && b[b.length - 1] === 0x3b ? "gif" : null;
  return null;
}

const SVG_FORBIDDEN: RegExp[] = [
  /<!DOCTYPE/i, /<!ENTITY/i, /<\?(?!xml\s)/i,
  /<\s*(script|iframe|embed|object|foreignObject|audio|video|link|meta|base|form|input|set|animate\w*|handler|listener)\b/i,
  /\son\w+\s*=/i,
  /(javascript|vbscript|data\s*:\s*text|data\s*:\s*application)\s*:?/i,
  // Länkar och referenser får bara peka inom filen (#id) eller vara inbäddade rasterbilder.
  /(?:xlink:)?href\s*=\s*["']?\s*(?!#|data:image\/(?:png|jpeg|webp|gif);base64,)[^"'\s>]/i,
  /url\(\s*["']?\s*(?!#)[^)]/i,
  /@import/i, /expression\s*\(/i, /&#/,
];

/** True när SVG-texten är en ren vektorbild utan skript, händelser, externa referenser eller inbäddad HTML. */
export function svgIsSafe(text: string): boolean {
  const t = text.replace(/^\uFEFF/, "").trim();
  if (t.length < 20 || t.includes("\u0000")) return false;
  const body = t.replace(/^<\?xml[^>]*\?>\s*/i, "").replace(/<!--[\s\S]*?-->/g, "").trim();
  if (!/^<svg[\s>]/i.test(body) || !/<\/svg>\s*$/i.test(body)) return false;
  return !SVG_FORBIDDEN.some((re) => re.test(body));
}

export type ImageCheck = { ok: true; kind: ImageKind; contentType: string } | { ok: false; error: string };

/**
 * Godkänner bara filer vars innehåll är den uppgivna, tillåtna bildtypen.
 * contentType i svaret kommer från innehållet och ska användas vid lagring.
 */
export function checkImageUpload(bytes: Uint8Array, declaredType: unknown, opts: { allow: ImageKind[]; maxBytes: number }): ImageCheck {
  const declared = KIND_BY_MIME[String(declaredType || "").toLowerCase()];
  if (!declared || !opts.allow.includes(declared)) return { ok: false, error: "Filtypen är inte tillåten." };
  if (!bytes.length) return { ok: false, error: "Filen är tom." };
  if (bytes.length > opts.maxBytes) return { ok: false, error: `Bilden får vara högst ${Math.round(opts.maxBytes / 1024 / 1024 * 10) / 10} MB.` };
  if (declared === "svg") {
    if (sniffRaster(bytes)) return { ok: false, error: "Filens innehåll stämmer inte med filtypen." };
    let text = "";
    try { text = new TextDecoder("utf-8", { fatal: true }).decode(bytes); } catch { return { ok: false, error: "SVG-filen går inte att läsa." }; }
    return svgIsSafe(text) ? { ok: true, kind: "svg", contentType: IMAGE_MIME.svg } : { ok: false, error: "SVG-filen innehåller otillåtet innehåll." };
  }
  const actual = sniffRaster(bytes);
  if (!actual) return { ok: false, error: "Filen är inte en giltig bild eller är skadad." };
  if (actual !== declared) return { ok: false, error: "Filens innehåll stämmer inte med filtypen." };
  return { ok: true, kind: actual, contentType: IMAGE_MIME[actual] };
}

/** Base64 till bytes; null när texten inte är giltig base64. */
export function decodeBase64(data: unknown): Uint8Array | null {
  if (typeof data !== "string" || !data) return null;
  try { return Uint8Array.from(atob(data.replace(/^data:[^;]+;base64,/, "")), (c) => c.charCodeAt(0)); } catch { return null; }
}
