import { unzipSync } from "fflate";
import { CRM_LAST_DOWNLOAD_KEY } from "@/lib/adminExports";

export const stockholmToday = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm" }).format(new Date());

export { snitcherCsv, type SnitcherCompany } from "../../supabase/functions/_shared/snitcherCsv.ts";

/**
 * Bygger och laddar ned CRM-paketet (zip). Delas av veckorutinen och exportfliken.
 * Kastar "401" vid utgången inloggning; returnerar filnamnen i paketet.
 */
export async function downloadCrmPackage(token: string, allFrom: string): Promise<string[]> {
  const to = stockholmToday();
  const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/export-crm-package?from=${encodeURIComponent(allFrom)}`, { headers: { Authorization: `Bearer ${token}` } });
  if (res.status === 401) throw new Error("401");
  if (!res.ok) {
    const code = await res.json().then((b) => String(b?.error || "")).catch(() => "");
    if (code === "subscribers_failed") throw new Error("Prenumerantlistan kunde inte hämtas. CRM-paketet avbröts för att inte missa avregistreringar.");
    if (code === "inside_failed") throw new Error("inside_export_failed");
    throw new Error("empty");
  }
  const zip = new Uint8Array(await res.arrayBuffer());
  const names: string[] = [];
  unzipSync(zip, { filter: (f) => { names.push(f.name); return false; } });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([zip], { type: "application/zip" }));
  a.download = `d365se-crm-paket-${to}.zip`;
  a.click();
  URL.revokeObjectURL(a.href);
  try { localStorage.setItem(CRM_LAST_DOWNLOAD_KEY, to); } catch { /* ignore */ }
  return names;
}
