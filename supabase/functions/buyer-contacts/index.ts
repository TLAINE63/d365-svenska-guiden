// Köparkontakter för admin: samlad läsning av befintliga listor (ingen egen lagring). Admin eller x-export-key.
import { createClient } from "npm:@supabase/supabase-js@2";
import { exportAuthOk, exportCors } from "../_shared/demandExportAuth.ts";
import { exportHeaders as baseHeaders, parseRange, toCsv } from "../_shared/demandExport.ts";
import { BUYER_CONTACT_COLUMNS, contactCsvRows, contactStats, fromForfragan, fromInquiry, fromLead, fromResultRequest, fromSubscriber, fromWebinarRegistration, sortAndFilter, type BuyerContact } from "../_shared/buyerContacts.ts";

const SOURCES: [string, string][] = [
  ["leads", "id,created_at,email,contact_name,company_name,source_page,source_type,selected_product,industry,company_size,message,is_partner_self"],
  ["inquiries", "id,created_at,email,contact_name,company,landing_page,source_page,inquiry_type,is_advisory,advisory_placement,help_with,product_area,timeframe,message,source_site"],
  ["forfragningar", "id,created_at,email,namn,source_page,kalla,produkt,bransch,antal_anstallda,tidplan,beskrivning"],
  ["result_summary_requests", "id,created_at,email,name,company,tool,source_page,follow_up,newsletter_optin,confirmed_at"],
  ["newsletter_subscribers", "id,created_at,email,first_name,last_name,company,source_page,list,status"],
  ["webinar_registrations", "id,created_at,email,first_name,last_name,company,source_page,webinar_id,cancelled_at,buying_stage"],
];

Deno.serve(async (req) => {
  const headers = { ...baseHeaders, ...exportCors(req) };
  const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { ...headers, "Content-Type": "application/json" } });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "GET") return new Response(null, { status: 405, headers });
  if (!(await exportAuthOk(req))) return new Response(null, { status: 401, headers });
  try {
    const url = new URL(req.url);
    if (!url.searchParams.get("from")) url.searchParams.set("from", new Date(Date.now() - 90 * 86400000).toISOString().slice(0, 10));
    const range = parseRange(url);
    if (!range) return json({ error: "Ogiltigt datumintervall." }, 400);
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const read = async (table: string, cols: string) => {
      const out: Record<string, unknown>[] = [];
      for (let offset = 0; offset < 20000; offset += 1000) {
        const { data, error } = await db.from(table).select(cols).gte("created_at", range.start).lt("created_at", range.end).order("created_at", { ascending: false }).range(offset, offset + 999);
        if (error) throw error;
        out.push(...((data || []) as unknown as Record<string, unknown>[]));
        if (!data || data.length < 1000) break;
      }
      return out;
    };
    const [leads, inquiries, forfragningar, results, subscribers, registrations] = await Promise.all(SOURCES.map(([t, c]) => read(t, c)));
    const { data: webinars } = await db.from("webinars").select("id,title");
    const titles = Object.fromEntries((webinars || []).map((w: { id: string; title: string }) => [w.id, w.title]));
    const all = [
      ...leads.map(fromLead), ...inquiries.map(fromInquiry), ...forfragningar.map(fromForfragan),
      ...results.map(fromResultRequest), ...subscribers.map(fromSubscriber), ...registrations.map((r) => fromWebinarRegistration(r, titles)),
    ].filter((r): r is BuyerContact => !!r);
    const rows = sortAndFilter(all, url.searchParams.get("type") || undefined);
    if (url.searchParams.get("format") === "csv") {
      return new Response("\uFEFF" + toCsv(BUYER_CONTACT_COLUMNS, contactCsvRows(rows)), { status: 200, headers: { ...headers, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="koparkontakter.csv"' } });
    }
    // Statistiken räknas alltid på alla typer, så fördelningen syns även när listan är filtrerad.
    return json({ rows: rows.slice(0, 2000), stats: contactStats(sortAndFilter(all)) });
  } catch (e) {
    console.error("buyer-contacts", (e as Error)?.message);
    return json({ error: "Kunde inte läsa köparkontakterna." }, 500);
  }
});
