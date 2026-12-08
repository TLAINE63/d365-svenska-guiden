import { PB_FOREGROUND, PB_LABELS, PB_LINE_MIX, PB_SOFT_MIX, PB_ACCENT_SPLIT, mixHex } from "./brandVars";
import type { PartnerBrandLabels, ResolvedPartnerBrand } from "./types";

/**
 * Partneranpassat block för månadsbrev, härlett ur PartnerBrandHeroCompact. Ren HTML med tabeller och
 * inline-stilar, utan React, så att samma funktion kan användas i webbläsaren och i en serverfunktion.
 * E-postklienter saknar color-mix, gradienter över bild och webbtypsnitt: färgerna räknas ut här,
 * toppstrecket är två celler och bilden visas bara när den är JPG eller PNG.
 */
export interface PartnerBrandNewsletterOptions {
  /** Partnerns profil på sajten som skickar brevet. */
  profileUrl: string;
  ctaLabel?: string;
  /** Brevets bredd i pixlar. */
  width?: number;
  /** E-postsäker bild (JPG eller PNG). Utan den visas ingen bild. */
  emailImageUrl?: string | null;
  /** Rubrik, ingress och punkter kan bytas mot brevets egna texter. */
  headline?: string | null;
  intro?: string | null;
  labels?: PartnerBrandLabels;
}

const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** Varumärkes- och produktnamn hålls ihop på en rad även i e-post. */
const NOWRAP = /(Microsoft Dynamics 365|Dynamics 365 Finance &amp; Supply Chain Management|Dynamics 365 Finance &amp; Supply Chain|Dynamics 365 F&amp;SCM|Dynamics 365 Customer Insights|Dynamics 365 Customer Service|Dynamics 365 Field Service|Dynamics 365 Contact Center|Dynamics 365 Sales|Dynamics 365|Business Central)/g;
const text = (v: string) => esc(v).replace(NOWRAP, (m) => m.replace(/ /g, "&nbsp;"));
const safeUrl = (v?: string | null) => (v && /^https:\/\//i.test(v) ? esc(v) : "");
const FONT = "'Manrope','Segoe UI',Helvetica,Arial,sans-serif";
const FONT_DISPLAY = "'Sora','Manrope','Segoe UI',Helvetica,Arial,sans-serif";

export function partnerBrandNewsletterHtml(brand: ResolvedPartnerBrand, opts: PartnerBrandNewsletterOptions): string {
  const labels = opts.labels ?? PB_LABELS.sv;
  const width = opts.width ?? 600;
  const { background: bg, primary, secondary, tone } = brand.colors;
  const fg = PB_FOREGROUND[tone];
  const soft = mixHex(fg, bg, PB_SOFT_MIX), line = mixHex(fg, bg, PB_LINE_MIX);
  const url = safeUrl(opts.profileUrl);
  const headline = opts.headline === undefined ? brand.headline : opts.headline;
  const intro = opts.intro === undefined ? brand.intro : opts.intro;
  const image = safeUrl(opts.emailImageUrl);
  const emailImage = image && /\.(jpe?g|png)(\?|$)/i.test(image) ? image : "";
  const logo = safeUrl(brand.logoUrl);
  const logoBg = brand.logoPlain ? bg : brand.logoOnDark ? "#171717" : "#ffffff";
  const pad = "padding:0 28px";
  const rows: string[] = [];
  rows.push(`<tr><td style="padding:0;font-size:0;line-height:0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td width="${PB_ACCENT_SPLIT}%" height="4" bgcolor="${primary}" style="height:4px;font-size:0;line-height:0">&nbsp;</td><td width="${100 - PB_ACCENT_SPLIT}%" height="4" bgcolor="${secondary}" style="height:4px;font-size:0;line-height:0">&nbsp;</td></tr></table></td></tr>`);
  if (emailImage) rows.push(`<tr><td style="padding:0;font-size:0;line-height:0">${url ? `<a href="${url}">` : ""}<img src="${emailImage}" width="${width}" alt="${esc(brand.image?.alt ?? "")}" style="display:block;width:100%;max-width:${width}px;height:auto;border:0">${url ? "</a>" : ""}</td></tr>${brand.image?.kind === "illustration" ? `<tr><td style="${pad};padding-top:6px;font:11px/1.3 ${FONT};color:${soft}">${esc(labels.illustration)}</td></tr>` : ""}`);
  rows.push(`<tr><td style="${pad};padding-top:${emailImage ? 14 : 24}px"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>${logo ? `<td valign="middle" bgcolor="${logoBg}" style="padding:${brand.logoPlain ? 0 : 6}px;border-radius:6px"><img src="${logo}" height="${brand.logoPlain ? 52 : 40}" alt="${esc(brand.name)}" style="display:block;height:${brand.logoPlain ? 52 : 40}px;width:auto;max-width:160px;border:0"></td><td width="14" style="width:14px;font-size:0">&nbsp;</td>` : ""}<td valign="middle"><div style="font:600 20px/1.25 ${FONT_DISPLAY};color:${fg}">${esc(brand.name)}</div><div style="font:12px/1.4 ${FONT};color:${soft}">${text(labels.partnerType)}</div></td></tr></table></td></tr>`);
  if (headline) rows.push(`<tr><td style="${pad};padding-top:16px;font:600 22px/1.25 ${FONT};color:${fg}">${text(headline)}</td></tr>`);
  if (intro) rows.push(`<tr><td style="${pad};padding-top:8px;font:16px/1.6 ${FONT};color:${soft}">${text(intro)}</td></tr>`);
  if (brand.applications.length) rows.push(`<tr><td style="${pad};padding-top:14px;font:500 12px/2.2 ${FONT};color:${fg}">${brand.applications.map((a) => `<span style="display:inline-block;border:1px solid ${line};border-radius:999px;padding:0 10px;margin:0 4px 4px 0;white-space:nowrap">${text(a.label)}</span>`).join("")}</td></tr>`);
  if (brand.differentiators.length) rows.push(`<tr><td style="${pad};padding-top:14px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="border-top:1px solid ${line};padding-top:12px;font:500 14px/1.7 ${FONT};color:${fg}">${brand.differentiators.map((d) => `<span style="color:${primary}">&#9679;</span>&nbsp; ${text(d)}`).join("<br>")}</td></tr><tr><td style="padding-top:6px;font:12px/1.4 ${FONT};color:${soft}">${esc(brand.differentiatorsLabel)}</td></tr></table></td></tr>`);
  rows.push(`<tr><td height="24" style="height:24px;font-size:0;line-height:0">&nbsp;</td></tr>`);
  const cta = url ? `<tr><td bgcolor="#ffffff" style="padding:14px 28px;border:1px solid #d9e0e3;border-top:0"><a href="${url}" style="font:600 15px/1.4 ${FONT};color:#b33a15;text-decoration:underline">${esc(opts.ctaLabel ?? `Se ${brand.name} på d365.se`)} &rarr;</a></td></tr>` : "";
  return `<table role="presentation" data-partner-brand="newsletter" width="${width}" cellpadding="0" cellspacing="0" border="0" align="center" style="width:100%;max-width:${width}px;border-collapse:collapse"><tr><td bgcolor="${bg}" style="padding:0;background:${bg}"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rows.join("")}</table></td></tr>${cta}</table>`;
}
