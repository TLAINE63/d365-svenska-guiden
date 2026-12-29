import type { PartnerBrandTheme } from "@/data/partnerBrandThemePrototype";
import type { PartnerDesign } from "../../supabase/functions/_shared/partnerDesign";

export * from "../../supabase/functions/_shared/partnerDesign";

/** Profilens tema ur en sparad design. Logotypversion och godkända frågor följer med från den tidigare designen. */
export function themeFromDesign(design: PartnerDesign, base?: PartnerBrandTheme): PartnerBrandTheme {
  return {
    variant: base?.variant ?? "varumarke", tone: design.tone, background: design.background, primary: design.primary, secondary: design.secondary,
    image: design.image, people: design.image, expression: base?.expression ?? "",
    compact: {
      name: design.name, headline: design.headline, intro: design.intro, differentiators: design.differentiators, image: design.image,
      // Den fria logotypen är gjord för den ursprungliga bakgrunden; på en annan ton visas den registrerade logotypen.
      logo: base?.tone === design.tone ? base?.compact?.logo : undefined,
      questions: base?.compact?.questions,
    },
  };
}

const longHex = (c: string) => (/^#[0-9a-f]{3}$/i.test(c) ? `#${c.slice(1).split("").map((x) => x + x).join("")}` : c);

/** Startvärden i formuläret: partnerns nuvarande design, eller ett tomt d365.se-utkast. */
export function designFromTheme(name: string, theme?: PartnerBrandTheme): PartnerDesign {
  const c = theme?.compact;
  return {
    tone: theme?.tone ?? "dark", background: longHex(theme?.background ?? "#0f172a"), primary: longHex(theme?.primary ?? "#d64a1f"), secondary: longHex(theme?.secondary ?? "#007c68"),
    name: c?.name ?? name, headline: c?.headline ?? "", intro: c?.intro ?? "", differentiators: c?.differentiators ?? [],
    image: { url: c?.image.url ?? "", alt: c?.image.alt ?? "", position: c?.image.position ?? "50% 40%" },
  };
}

const PREVIEW_KEY = "partner-design-preview";
/** Ett osparat utkast förs över till förhandsvisningen i samma webbläsare och lämnar den aldrig. */
export function storeDesignPreview(slug: string, design: PartnerDesign) {
  window.localStorage.setItem(PREVIEW_KEY, JSON.stringify({ slug, design }));
}
export function readDesignPreview(slug: string): PartnerDesign | null {
  try {
    const v = JSON.parse(window.localStorage.getItem(PREVIEW_KEY) || "null");
    return v?.slug === slug ? v.design : null;
  } catch {
    return null;
  }
}
