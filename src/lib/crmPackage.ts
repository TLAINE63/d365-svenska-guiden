import { zipSync, strToU8 } from "fflate";
import { supabase } from "@/integrations/supabase/client";
import { CRM_LAST_DOWNLOAD_KEY } from "@/lib/adminExports";
import { INSIDE_NEWSLETTER_RULES } from "../../supabase/functions/_shared/insideExport.ts";
import { focusAreas, journeyStepCells, observedStageCell, JOURNEY_STEP_COLUMNS, type CompanySignalCells } from "@/lib/snitcherJourney";

export const stockholmToday = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm" }).format(new Date());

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

export function snitcherCsv(companies: SnitcherCompany[]): string {
      const header = ["Företag", "Domän", "Bransch", "Storlek", "Omsättning", "Ort", "Land", "Först sedd", "Senast sedd", "Besök", "Sidvisningar", "Besökta sidor", "Partner-besök", "Köpresesteg (observerat)", "Fokusområden", ...JOURNEY_STEP_COLUMNS];
      const toPath = (u: string) => { try { const x = new URL(u); return x.pathname + x.search; } catch { return u; } };
      return [header.join(";")].concat(companies.map((r) => [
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

/**
 * Bygger och laddar ned CRM-paketet (zip). Delas av veckorutinen och exportfliken.
 * Kastar "401" vid utgången inloggning; returnerar filnamnen i paketet.
 */
export async function downloadCrmPackage(token: string, allFrom: string): Promise<string[]> {
    const to = stockholmToday();
    const f = encodeURIComponent(allFrom), t = encodeURIComponent(to);
    const files: Record<string, Uint8Array> = {};
    const get = async (name: string, query: string) => {
      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/${query}`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.status === 401) throw new Error("401");
      if (res.ok) files[name] = new Uint8Array(await res.arrayBuffer());
    };
    await get("demand-leads.csv", `export-demand-leads?from=${f}&to=${t}`);
    await get("demand-events.csv", `export-demand-events?from=${f}&to=${t}&company=1`);
    const { data, error: sErr } = await supabase.functions.invoke("manage-partner-reports", {
      body: { action: "list_all_visitors", token, period_start: allFrom, period_end: to },
    });
    if (!sErr && !data?.error) files["snitcher-besokare.csv"] = strToU8("\uFEFF" + snitcherCsv(data.companies || []));
    await get("partnersegment.csv", "admin-partner-segments");
    await get("isv-produkter.csv", "export-isv-products");
    await get("isv-statistik.csv", "export-isv-stats?days=90");
    await get("partnerstatistik.csv", "export-partner-stats");
    await get("trafik.csv", "export-traffic-stats?file=trafik.csv");
    await get("toppsidor.csv", "export-traffic-stats?file=toppsidor.csv");
    await get("kopresor.csv", "export-journey-stats");
    await get("stadier.csv", "export-stage-stats");
    await get("sokprestanda.csv", "export-search-stats");
    await get("filterstatistik.csv", "export-filter-stats");
    await get("vaam-handelser.csv", "export-vaam-events");
    await get("samtycke.csv", "export-consent-stats?file=samtycke.csv");
    await get("artiklar.csv", "export-articles?file=artiklar.csv");
    await get("inside-intervjuer.csv", "export-articles?file=inside-intervjuer.csv");
    if (!files["inside-intervjuer.csv"]) throw new Error("inside_export_failed");
    files["kundbrev-inside-instruktion.txt"] = strToU8(INSIDE_NEWSLETTER_RULES);
    await get("prenumeranter.csv", "newsletter-subscription?action=csv");
    if (!files["prenumeranter.csv"]) throw new Error("Prenumerantlistan kunde inte hämtas. CRM-paketet avbröts för att inte missa avregistreringar.");
  const names = Object.keys(files);
  if (names.length === 0) throw new Error("empty");
  const zip = zipSync(files);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([zip], { type: "application/zip" }));
  a.download = `d365se-crm-paket-${to}.zip`;
  a.click();
  URL.revokeObjectURL(a.href);
  try { localStorage.setItem(CRM_LAST_DOWNLOAD_KEY, to); } catch { /* ignore */ }
  return names;
}
