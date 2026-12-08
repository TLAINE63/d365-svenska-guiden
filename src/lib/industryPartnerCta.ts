/**
 * Branschsidor 2027: vilken väg inledningens knapp erbjuder utifrån vad partnerlistan faktiskt visar.
 * Knappen räknar alla partners i listan (verifierade partnerprofiler och grundprofiler, varje partner en gång),
 * raden under knappen visar fördelningen och utelämnar en kategori utan träffar. Saknas partners helt leder
 * knappen till rådgivningen. Tills uppgifterna är hämtade lovas varken antal eller tom lista.
 */
export type IndustryPartnerCta = { kind: "partners" | "help"; label: string; detail?: string };

const many = (n: number) => (n === 1 ? "en partner" : `${n} partners`);
export const INDUSTRY_HELP_CTA = "Få hjälp att hitta rätt partner";

export function industryPartnerCta({ verified, basic, loading }: { verified: number; basic: number; loading: boolean }): IndustryPartnerCta {
  if (loading) return { kind: "partners", label: "Utforska partners inom branschen" };
  const total = verified + basic;
  if (total === 0) return { kind: "help", label: INDUSTRY_HELP_CTA };
  const detail = [
    verified > 0 && (verified === 1 ? "1 verifierad partnerprofil" : `${verified} verifierade partnerprofiler`),
    basic > 0 && (basic === 1 ? "1 grundprofil" : `${basic} grundprofiler`),
  ].filter(Boolean).join(" · ");
  return { kind: "partners", label: `Utforska ${many(total)} inom branschen`, detail };
}
