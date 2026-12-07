import kunddialog from "@/assets/brand-preview/kunddialog.jpg.asset.json";
import bygg from "@/assets/brand-preview/bygg.jpg.asset.json";
import mode from "@/assets/brand-preview/mode.jpg.asset.json";
import samarbete from "@/assets/brand-preview/samarbete.jpg.asset.json";
import specialister from "@/assets/brand-preview/specialister.jpg.asset.json";

/**
 * Partner Brand Theme, prototyp (2026-12-07). Tillfällig konfiguration för förhandsvisningen
 * /forhandsvisning/premiumprofil/. Färgerna är avlästa från partnernas publika webbplatser och
 * inte bekräftade av partnerna. Bilderna är genererade exempel, inte partnerns eget material.
 * Används inte av publicerade profiler och lagras inte i databasen.
 */
export type HeroVariant = "varumarke" | "bild" | "manniskor";

export const HERO_VARIANTS: { value: HeroVariant; label: string; description: string }[] = [
  { value: "varumarke", label: "Varumärke", description: "Partnerns färger bär inledningen." },
  { value: "bild", label: "Branschbild", description: "En bild från kundens bransch eller verksamhet." },
  { value: "manniskor", label: "Människor", description: "Människorna och kompetensen bakom erbjudandet." },
];

export interface PartnerBrandTheme {
  /** Förvald variant för partnern. */
  variant: HeroVariant;
  /** Ljust eller mörkt uttryck; styr textfärgen. */
  tone: "dark" | "light";
  background: string;
  /** Primär varumärkesfärg: markeringar och former. */
  primary: string;
  secondary: string;
  /** Bild för varianten Branschbild. */
  image: { url: string; alt: string; position?: string };
  /** Bild för varianten Människor. */
  people: { url: string; alt: string; position?: string };
  /** Uttrycket varianten ska förmedla, enligt underlaget. */
  expression: string;
  /** Designjustering version 2: kompakt inledning. Texterna är redaktionella förslag som partnern ska bekräfta. */
  compact?: { headline: string; intro: string; differentiators: string[]; image: { url: string; alt: string; position?: string } };
}

const IMG = {
  bygg: { url: bygg.url, alt: "Flervåningshus under uppförande med byggkran i kvällsljus", position: "70% 50%" },
  mode: { url: mode.url, alt: "Klädställning och vikta plagg i en ljus studio", position: "75% 50%" },
  samarbete: { url: samarbete.url, alt: "Tre kollegor som arbetar tillsammans vid ett bord", position: "50% 35%" },
  specialister: { url: specialister.url, alt: "Två konsulter i samtal vid en glasvägg med anteckningar", position: "60% 35%" },
};

export const PARTNER_BRAND_THEMES: Record<string, PartnerBrandTheme> = {
  fellowmind: { variant: "manniskor", tone: "dark", background: "#063f31", primary: "#f05027", secondary: "#c514b4", image: IMG.mode, people: IMG.samarbete, expression: "Mänskligt, modernt och relationsorienterat." },
  "4ps-sweden": { variant: "bild", tone: "dark", background: "#2f3344", primary: "#00bee1", secondary: "#ed7520", image: IMG.bygg, people: IMG.samarbete, expression: "Bygg- och entreprenadnära. Besökaren ska känna igen sin bransch." },
  "b3-elevate": { variant: "manniskor", tone: "dark", background: "#14004d", primary: "#0ccccc", secondary: "#ff4f94", image: IMG.mode, people: IMG.specialister, expression: "Personlighet, specialistkompetens och moderna kundprocesser.",
    compact: {
      headline: "Specialister på CRM och AI‑drivna kundprocesser.",
      intro: "Utvecklar försäljning, kundservice och kundrelationer med Microsoft Dynamics 365. Särskild erfarenhet av medlemsorganisationer.",
      differentiators: ["Renodlad CRM-specialist", "Erfarenhet av medlemsorganisationer", "AI och automation i kundprocesser"],
      image: { url: kunddialog.url, alt: "Två personer i kunddialog vid en bärbar dator", position: "70% 35%" },
    } },
  adbriq: { variant: "bild", tone: "dark", background: "#132032", primary: "#f07d18", secondary: "#9aafb4", image: IMG.mode, people: IMG.samarbete, expression: "Mode, design, handel och textil." },
  columbus: { variant: "varumarke", tone: "dark", background: "#0e3a5e", primary: "#f58220", secondary: "#389f9e", image: IMG.bygg, people: IMG.specialister, expression: "Internationell verksamhetsutveckling och industriell transformation." },
  vivicta: { variant: "varumarke", tone: "dark", background: "#00472e", primary: "#41f0aa", secondary: "#b3f9dd", image: IMG.bygg, people: IMG.specialister, expression: "Teknik, affärskritiska verksamheter och långsiktig utveckling." },
  bisqo: { variant: "varumarke", tone: "light", background: "#fffdfa", primary: "#008eaa", secondary: "#f9c55f", image: IMG.mode, people: IMG.samarbete, expression: "Tillgänglighet, affärsnärhet och enkelhet för växande företag." },
};

export const BRAND_PREVIEW_PARTNERS: { slug: string; name: string }[] = [
  { slug: "fellowmind", name: "Fellowmind" },
  { slug: "4ps-sweden", name: "4PS Sweden" },
  { slug: "b3-elevate", name: "B3 Elevate" },
  { slug: "adbriq", name: "adbriq" },
  { slug: "columbus", name: "Columbus" },
  { slug: "vivicta", name: "Vivicta" },
  { slug: "bisqo", name: "Bisqo" },
];
