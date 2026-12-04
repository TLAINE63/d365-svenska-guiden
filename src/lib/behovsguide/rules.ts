// Behovsguidens regler (instruktion 2.3 Del 3). Värdena här är startvärden: de som sparats i admin ersätter dem
// fält för fält, och ogiltiga värden ignoreras, så att en felaktig inställning aldrig kan stoppa guiden.
import type { Area } from "./config";

export interface GuideRules {
  /** 3.2 Business Central eller Finance & Supply Chain Management. */
  fscm: {
    /** Så här många indikatorer eller färre ger Business Central. */
    bcMax: number;
    /** Så här många indikatorer eller fler ger Finance & Supply Chain Management. Däremellan är det oklart. */
    fscmMin: number;
    userBands: string[];
    employeeBands: string[];
    systems: string[];
  };
  /** 3.3 Project Operations kräver minst så här många användare. */
  po: { userBands: string[] };
  /** 3.4 När det som finns i affärssystemet kan räcka. */
  enough: { salesTeamBands: string[]; userBands: string[]; technicianBands: string[] };
  /** 3.5 Dynamics 365 passar kanske inte just nu. */
  notNow: { employeeBands: string[]; systems: string[]; maxAreas: number; textSmall: string; textEarly: string };
  /** 3.8 Styrka. */
  strength: { strongMinAnswers: number; unsureShare: number };
  /** Skärm 4: ordningen som avgör huvudspår när besökaren inte har prioriterat. */
  mainOrder: Area[];
  texts: { bcSalesEnough: string; bcServiceEnough: string; inMindSame: string; aiDataFirst: string; aiNotMicrosoft: string };
}

export const DEFAULT_RULES: GuideRules = {
  fscm: { bcMax: 1, fscmMin: 3, userBands: ["150_499", "500"], employeeBands: ["1000"], systems: ["ax", "fscm", "sap"] },
  po: { userBands: ["50_149", "150_499", "500"] },
  enough: { salesTeamBands: ["lt5"], userBands: ["lt10"], technicianBands: ["lt10"] },
  notNow: {
    employeeBands: ["lt10"], systems: ["fortnox", "visma"], maxAreas: 1,
    textSmall: "Utifrån era svar är det inte säkert att ett nytt affärssystem lönar sig just nu. Många företag i er storlek klarar sig bra med det de har, om det används fullt ut. Det kan vara värt att se över arbetssätt och integrationer först.",
    textEarly: "Ni är tidigt i processen. Innan ni tittar på system lönar det sig att bli överens internt om vad som ska bli bättre.",
  },
  strength: { strongMinAnswers: 3, unsureShare: 0.5 },
  mainOrder: ["ekonomi", "lager", "produktion", "salj", "kundservice", "projekt"],
  texts: {
    bcSalesEnough: "Business Central har grundläggande kontakt- och säljstöd som kan räcka till en början. Sales blir aktuellt när ni behöver prognoser, längre säljprocesser eller fler säljare.",
    bcServiceEnough: "Servicefunktionerna i Business Central kan räcka till en början. Customer Service eller Field Service blir aktuellt när ni behöver fler kanaler, större planering eller arbete utan uppkoppling.",
    inMindSame: "Det stämmer med det ni redan tittar på.",
    aiDataFirst: "AI blir inte bättre än underlaget. Börja med att samla data och se över integrationer.",
    aiNotMicrosoft: "Era nuvarande system är inte Microsoft-baserade. Copilot och agenter i Dynamics 365 förutsätter i så fall ett systembyte eller integrationer mot era nuvarande system.",
  },
};

const num = (v: unknown, min: number, max: number) => (typeof v === "number" && Number.isFinite(v) && v >= min && v <= max ? v : null);
const ids = (v: unknown) => (Array.isArray(v) && v.every((x) => typeof x === "string" && /^[a-z0-9_]{1,40}$/.test(x)) ? (v as string[]).slice(0, 20) : null);
const text = (v: unknown) => (typeof v === "string" && v.trim().length >= 10 && v.length <= 600 ? v.trim() : null);

/** Slår ihop sparade regler med startvärdena. Okända fält och ogiltiga värden ersätts med startvärdet. */
export function parseGuideRules(raw: unknown): GuideRules {
  let v: any = raw;
  if (typeof raw === "string") { try { v = JSON.parse(raw); } catch { v = null; } }
  if (!v || typeof v !== "object") return DEFAULT_RULES;
  const d = DEFAULT_RULES;
  const pick = <T extends Record<string, unknown>>(src: any, def: T, kinds: Record<keyof T, "num" | "ids" | "text" | "share">): T =>
    Object.fromEntries((Object.keys(def) as (keyof T)[]).map((k) => {
      const x = src?.[k];
      const got = kinds[k] === "num" ? num(x, 0, 20) : kinds[k] === "share" ? num(x, 0.1, 1) : kinds[k] === "ids" ? ids(x) : text(x);
      return [k, got ?? def[k]];
    })) as T;
  const fscm = pick(v.fscm, d.fscm, { bcMax: "num", fscmMin: "num", userBands: "ids", employeeBands: "ids", systems: "ids" });
  // Gränserna måste hänga ihop, annars gäller startvärdena.
  const sane = fscm.fscmMin > fscm.bcMax;
  return {
    fscm: sane ? fscm : { ...fscm, bcMax: d.fscm.bcMax, fscmMin: d.fscm.fscmMin },
    po: pick(v.po, d.po, { userBands: "ids" }),
    enough: pick(v.enough, d.enough, { salesTeamBands: "ids", userBands: "ids", technicianBands: "ids" }),
    notNow: pick(v.notNow, d.notNow, { employeeBands: "ids", systems: "ids", maxAreas: "num", textSmall: "text", textEarly: "text" }),
    strength: pick(v.strength, d.strength, { strongMinAnswers: "num", unsureShare: "share" }),
    mainOrder: (ids(v.mainOrder) as Area[] | null) ?? d.mainOrder,
    texts: pick(v.texts, d.texts, { bcSalesEnough: "text", bcServiceEnough: "text", inMindSame: "text", aiDataFirst: "text", aiNotMicrosoft: "text" }),
  };
}
