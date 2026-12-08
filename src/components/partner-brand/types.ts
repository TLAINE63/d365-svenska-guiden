/**
 * Partner Design System: gemensam varumärkesmodell för d365.se, businesscentral.se och d365guide.com.
 * d365.se är master. Modellen återanvänder befintliga fält; se docs/PARTNER-DESIGN-SYSTEM.md för fältkartan.
 * Verifiering, Premium och varumärkesdata är tre separata egenskaper och får aldrig härledas ur varandra.
 */
export const PARTNER_BRAND_SCHEMA_VERSION = "1.0";

export interface PartnerBrandColors {
  /** Ljust eller mörkt uttryck; styr textfärgen. */
  tone: "dark" | "light";
  background: string;
  /** Primär varumärkesfärg: markeringar, punkter och 70 % av toppstrecket. */
  primary: string;
  /** Sekundär varumärkesfärg: 30 % av toppstrecket. */
  secondary: string;
}

/** Var en uppgift kommer ifrån och om partnern har bekräftat den. */
export interface BrandSource {
  origin: "partner" | "redaktion" | "publik-kalla" | "illustration";
  confirmedByPartner: boolean;
  /** ÅÅÅÅ-MM-DD när uppgiften senast kontrollerades, om det är känt. */
  checkedAt?: string | null;
  note?: string;
}

export interface BrandImage {
  url: string;
  alt: string;
  /** CSS object-position, till exempel "60% 45%". */
  position?: string;
  /** Illustrationer märks alltid "Illustrationsbild". */
  kind: "illustration" | "foto" | "partner";
}

export interface BrandCopy {
  headline?: string | null;
  intro?: string | null;
  /** Högst tre visas. */
  differentiators: string[];
}

export interface BrandApplication { key: string; label: string; icon?: string }

export interface PartnerBrand {
  schemaVersion: typeof PARTNER_BRAND_SCHEMA_VERSION;
  /** d365.se:s partner-id (master). Andra sajter matchar på slug. */
  partnerId: string | null;
  slug: string;
  /** Registrerat namn. */
  name: string;
  /** Varumärkesnamn i rubriker ("Bisqo", inte "Bisqo AB"). */
  displayName: string;
  logo: { url: string | null; /** Fri logotyp utan egen platta. */ plainUrl?: string | null; /** Logotypen är gjord för mörk bakgrund. */ onDark: boolean };
  /** null betyder att partnern saknar varumärkesdata: reservdesignen används. */
  colors: PartnerBrandColors | null;
  /** Partnerns bild för inledningen. Produktområden kan ha egna bilder. */
  image: BrandImage | null;
  productImages: Record<string, BrandImage>;
  copy: BrandCopy;
  /** Produktspecifika rubriker och ingresser; saknas en nyckel används copy. */
  productCopy: Record<string, BrandCopy>;
  applications: BrandApplication[];
  status: {
    /** d365.se har granskat partnerns registrerade uppgifter. */
    verified: boolean;
    verifiedAt: string | null;
    /** Kommersiell nivå. Påverkar aldrig verifiering eller ordning. */
    premium: boolean;
  };
  sources: { colors: BrandSource; copy: BrandSource; image: BrandSource; logo: BrandSource };
  /** Språkversioner per språkkod. Svenska är grunden och reserven. */
  locales: Record<string, { displayName?: string; copy?: BrandCopy; productCopy?: Record<string, BrandCopy> }>;
}

/** Det en komponent behöver för att rita en partner: allt redan valt för produktområde och språk, med reservdesign där data saknas. */
export interface ResolvedPartnerBrand {
  slug: string;
  name: string;
  logoUrl: string | null;
  /** Logotypen visas direkt på bakgrunden, utan platta. */
  logoPlain: boolean;
  logoOnDark: boolean;
  colors: PartnerBrandColors;
  /** Sann när partnern saknar egna färger och d365.se:s reservdesign används. */
  isFallback: boolean;
  headline: string | null;
  intro: string | null;
  differentiators: string[];
  /** Källrad under punkterna. */
  differentiatorsLabel: string;
  applications: BrandApplication[];
  image: BrandImage | null;
  verified: boolean;
  verifiedAt: string | null;
  premium: boolean;
}

export interface PartnerBrandLabels {
  partnerType: string;
  illustration: string;
  applications: string;
  verified: string;
  /** Punkterna är partnerns egna. */
  sourcePartner: string;
  /** Punkterna är sammanställda av redaktionen och inte bekräftade. */
  sourceEditorial: string;
}
