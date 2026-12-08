/**
 * Branschsidor 2027: vilken väg inledningens knapp erbjuder utifrån vad partnerlistan faktiskt visar.
 * Verifierade partners räknas först; saknas de räknas partners med grundprofil; saknas båda leder knappen
 * till rådgivningen i stället för en tom lista. Tills uppgifterna är hämtade lovas varken antal eller tom lista.
 */
export type IndustryPartnerCta = { kind: "partners" | "help"; label: string };

const many = (n: number) => (n === 1 ? "en partner" : `${n} partners`);
export const INDUSTRY_HELP_CTA = "Få hjälp att hitta rätt partner";

export function industryPartnerCta({ verified, basic, loading }: { verified: number; basic: number; loading: boolean }): IndustryPartnerCta {
  if (verified > 0) return { kind: "partners", label: `Hitta ${many(verified)} inom branschen` };
  if (loading) return { kind: "partners", label: "Utforska partners inom branschen" };
  if (basic > 0) return { kind: "partners", label: `Utforska ${many(basic)} inom branschen` };
  return { kind: "help", label: INDUSTRY_HELP_CTA };
}
