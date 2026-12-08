// Svar som besökaren redan har lämnat i Min plan eller i en tidigare körning. De förifylls och visas som
// "Vi har redan: ... Ändra" i stället för att frågan ställs igen. Bara entydiga värden översätts, inget gissas.
import { STANDARD_INDUSTRIES } from "@/data/standardIndustries";
import type { Answers } from "./config";

/** Fälten på skärm 3 och 5 som kan vara kända sedan tidigare. */
export const KNOWN_FIELDS = ["sysErp", "sysCrm", "sysService", "sysProject", "industry", "employees", "users", "companies"] as const;

const SIZE: Record<string, string> = { "50-99": "50_249", "100-249": "50_249", "250-999": "250_999", "1.000-4.999": "1000", ">5.000": "1000" };
const ERP: Record<string, string> = { ax2012: "ax", nav: "nav", sap: "sap", ifs: "ifs", other: "annat", oracle: "annat", excel: "excel" };

export interface PlanKnown { industry?: string | null; size?: string | null; currentErp?: unknown }

/** Kända svar ur Min plan: bransch, storlek och nuvarande affärssystem. */
export function knownFromPlan(plan: PlanKnown): Answers {
  const out: Answers = {};
  const ind = String(plan.industry || "").trim().toLowerCase();
  const industry = STANDARD_INDUSTRIES.find((i) => i.slug === ind || i.name.toLowerCase() === ind);
  if (industry) out.industry = [industry.slug];
  const size = SIZE[String(plan.size || "")];
  if (size) out.employees = [size];
  const erp = ERP[String(plan.currentErp || "")];
  if (erp) out.sysErp = [erp];
  return out;
}

/** Svaren om nuläge och företag från en tidigare körning, som behålls när besökaren börjar om. */
export function knownFromAnswers(a: Answers): Answers {
  return Object.fromEntries(KNOWN_FIELDS.filter((k) => a[k]?.length).map((k) => [k, a[k]]));
}

/**
 * Bransch som följer med i adressen från en branschsida (?bransch=<slug>). Bara sajtens standardbranscher godtas.
 * Värdet är ett förslag: det sparas inte och blir ett svar först när besökaren bekräftar det.
 */
export function industryFromParam(value: string | null | undefined): string | undefined {
  const v = String(value || "").trim().toLowerCase();
  return STANDARD_INDUSTRIES.find((i) => i.slug === v)?.slug;
}

export const SUGGESTED_INDUSTRY_NOTE = { lead: "Föreslagen bransch", text: "Förifyllt utifrån sidan ni kom från." };
// En sparad bransch kan komma från ett äldre sidbesök, så den beskrivs inte som besökarens eget svar förrän den bekräftats.
export const PLAN_INDUSTRY_NOTE = { lead: "Tidigare sparad bransch – stämmer den fortfarande?", text: "" };
export const CONFIRMED_INDUSTRY_NOTE = { lead: "Bekräftad bransch", text: "" };
