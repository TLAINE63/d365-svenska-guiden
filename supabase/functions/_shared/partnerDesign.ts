// Partnerprofilens inledning: gemensam form och kontroll för Redaktionen, servern och publicerade profiler.
export interface PartnerDesign {
  tone: "dark" | "light";
  background: string;
  primary: string;
  secondary: string;
  name: string;
  headline: string;
  intro: string;
  differentiators: string[];
  image: { url: string; alt: string; position: string };
}

export const DESIGN_MAX = { name: 60, headline: 90, intro: 260, differentiator: 60, alt: 160 } as const;
const HEX = /^#[0-9a-f]{6}$/i;
/** Textfärgen per uttryck, samma som i profilens inledning. */
const TEXT = { dark: "#ffffff", light: "#1f2a33" } as const;

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Bara sajtens egna bildadresser: projektets bildlager eller uppladdade designbilder. */
export const isDesignImageUrl = (url: string) =>
  /^\/__l5e\/assets-v1\/[a-z0-9-]+\/[\w.-]+$/i.test(url)
  || /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/partner-logos\/profildesign\/[\w./-]+$/i.test(url);

const text = (v: unknown) => (typeof v === "string" ? v.replace(/\s*\u2014\s*/g, ", ").trim() : "");

/** Städar och kontrollerar en design. Felen är skrivna för den som fyller i formuläret. */
export function checkPartnerDesign(input: unknown): { design: PartnerDesign; errors: string[] } {
  const v = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const img = (v.image && typeof v.image === "object" ? v.image : {}) as Record<string, unknown>;
  const design: PartnerDesign = {
    tone: v.tone === "light" ? "light" : "dark",
    background: text(v.background), primary: text(v.primary), secondary: text(v.secondary),
    name: text(v.name), headline: text(v.headline), intro: text(v.intro),
    differentiators: (Array.isArray(v.differentiators) ? v.differentiators : []).map(text).filter(Boolean),
    image: { url: text(img.url), alt: text(img.alt), position: text(img.position) || "50% 40%" },
  };
  const errors: string[] = [];
  const colors = { Bakgrundsfärgen: design.background, Huvudfärgen: design.primary, Accentfärgen: design.secondary };
  for (const [label, value] of Object.entries(colors)) if (!HEX.test(value)) errors.push(`${label} ska anges som # följt av sex tecken, till exempel #0E3A5E.`);
  if (HEX.test(design.background) && contrastRatio(design.background, TEXT[design.tone]) < 4.5) errors.push("Texten blir svårläst mot bakgrundsfärgen. Välj en annan bakgrund eller byt mellan ljus och mörk.");
  const max = (label: string, value: string, limit: number, required = true) => {
    if (required && !value) errors.push(`${label} saknas.`);
    else if (value.length > limit) errors.push(`${label} får vara högst ${limit} tecken (nu ${value.length}).`);
  };
  max("Visningsnamnet", design.name, DESIGN_MAX.name);
  max("Rubriken", design.headline, DESIGN_MAX.headline);
  max("Ingressen", design.intro, DESIGN_MAX.intro);
  if (design.differentiators.length < 1 || design.differentiators.length > 3) errors.push("Ange en till tre korta punkter.");
  design.differentiators.forEach((d, i) => max(`Punkt ${i + 1}`, d, DESIGN_MAX.differentiator));
  if (!isDesignImageUrl(design.image.url)) errors.push("Välj eller ladda upp en bild.");
  max("Bildbeskrivningen", design.image.alt, DESIGN_MAX.alt);
  if (!/^\d{1,3}% \d{1,3}%$/.test(design.image.position)) errors.push("Bildens utsnitt är ogiltigt.");
  return { design, errors };
}
