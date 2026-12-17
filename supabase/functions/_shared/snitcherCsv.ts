// besok.csv i CRM-paketet: identifierade företag (Snitcher). Samma kolumner och format som tidigare snitcher-besokare.csv.
import { focusAreas, journeyStepCells, observedStageCell, JOURNEY_STEP_COLUMNS, type CompanySignalCells } from "./snitcherJourney.ts";

export interface SnitcherCompany {
  company_name: string | null;
  company_domain: string | null;
  company_industry: string | null;
  company_size: string | null;
  company_country: string | null;
  company_city?: string | null;
  company_revenue?: string | null;
  urls?: string[];
  signal?: CompanySignalCells | null;
  session_count: number;
  url_count: number;
  partner_slugs: string[];
  first_seen: string | null;
  last_seen: string | null;
}

export const SNITCHER_COLUMNS = ["Företag", "Domän", "Bransch", "Storlek", "Omsättning", "Ort", "Land", "Först sedd", "Senast sedd", "Besök", "Sidvisningar", "Besökta sidor", "Partner-besök", "Köpresesteg (observerat)", "Fokusområden", ...JOURNEY_STEP_COLUMNS];

export function snitcherCsv(companies: SnitcherCompany[]): string {
  const toPath = (u: string) => { try { const x = new URL(u); return x.pathname + x.search; } catch { return u; } };
  return [SNITCHER_COLUMNS.join(";")].concat(companies.map((r) => [
    r.company_name ?? "",
    r.company_domain ?? "",
    r.company_industry ?? "",
    r.company_size ?? "",
    r.company_revenue ?? "",
    r.company_city ?? "",
    r.company_country ?? "",
    (r.first_seen ?? "").slice(0, 10),
    (r.last_seen ?? "").slice(0, 10),
    r.session_count,
    r.url_count,
    [...new Set((r.urls ?? []).map(toPath))].slice(0, 150).join(" | "),
    r.partner_slugs.join("|"),
    observedStageCell(r.urls ?? [], r.signal),
    focusAreas(r.urls ?? []).join(" | "),
    ...journeyStepCells(r.urls ?? [], r.signal),
  ].map((v) => { const t = String(v); return `"${(/^[=+\-@]/.test(t) ? "'" + t : t).replace(/"/g, '""')}"`; }).join(";"))).join("\n");
}
