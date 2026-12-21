import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { z } from "npm:zod@3.25.76";
import { getCorsHeaders, json, verifyAdminJWT } from "../_shared/isvAuth.ts";
import { periodError } from "../_shared/commercialAgreements.ts";

const date = z.string().nullable();
const fee = z.number().finite().nonnegative().nullable();
const partnerFields = z.object({
  agreement_signed: z.boolean(), billing_interval: z.enum(["month", "year"]),
  monthly_fee: fee, annual_fee: fee, annual_start_date: date, annual_end_date: date,
  has_finders_fee: z.boolean(), finders_fee_signed_at: date, finders_fee_notes: z.string().max(4000).nullable(),
}).strict();
const isvFields = z.object({
  presence_agreement_signed: z.boolean(), presence_annual_fee: fee,
  presence_start_date: date, presence_end_date: date,
  presence_extra_products: z.number().int().nonnegative().max(10000), presence_notes: z.string().max(4000).nullable(),
}).strict();
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("list") }).strict(),
  z.object({ action: z.literal("save_partner"), id: z.string().uuid(), fields: partnerFields }).strict(),
  z.object({ action: z.literal("save_isv"), slug: z.string().min(1).max(120), fields: isvFields }).strict(),
]);

Deno.serve(async req => {
  const cors = getCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "Metoden stöds inte" }, 405, cors);
  const token = (req.headers.get("authorization") || "").replace(/^Bearer /, "");
  if (!await verifyAdminJWT(token, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "")) return json({ error: "Unauthorized" }, 401, cors);
  try {
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) return json({ error: "Kontrollera avtalsuppgifterna." }, 400, cors);
    const body = parsed.data;
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    if (body.action === "list") {
      async function all(table: string, columns: string, key: string) {
        const rows: Record<string, unknown>[] = [];
        for (;;) {
          const { data, error } = await db.from(table).select(columns).order(key).range(rows.length, rows.length + 499);
          if (error) throw error;
          if (!data?.length) break;
          rows.push(...data);
        }
        return rows;
      }
      const [partners, vendors, internal] = await Promise.all([
        all("partners", "id,slug,name,agreement_signed,billing_interval,monthly_fee,annual_fee,annual_start_date,annual_end_date,has_finders_fee,finders_fee_signed_at,finders_fee_notes", "id"),
        all("isv_vendors", "slug,name,premium_vendor,extra_premium_products", "slug"),
        all("isv_vendor_internal", "vendor_slug,presence_agreement_signed,presence_annual_fee,presence_start_date,presence_end_date,presence_extra_products,presence_notes", "vendor_slug"),
      ]);
      const bySlug = new Map(internal.map(row => [row.vendor_slug, row]));
      return json({ partners, vendors: vendors.map(row => ({ ...row, ...bySlug.get(row.slug) })) }, 200, cors);
    }
    if (body.action === "save_partner") {
      const f = body.fields;
      const error = periodError(f.annual_start_date, f.annual_end_date) || periodError(f.finders_fee_signed_at, null);
      if (error) return json({ error }, 400, cors);
      const result = await db.from("partners").update(f).eq("id", body.id).select("id").maybeSingle();
      if (result.error) throw result.error;
      if (!result.data) return json({ error: "Partnern finns inte." }, 404, cors);
    } else {
      const error = periodError(body.fields.presence_start_date, body.fields.presence_end_date);
      if (error) return json({ error }, 400, cors);
      const vendor = await db.from("isv_vendors").select("slug").eq("slug", body.slug).maybeSingle();
      if (vendor.error) throw vendor.error;
      if (!vendor.data) return json({ error: "Leverantören finns inte." }, 404, cors);
      const result = await db.from("isv_vendor_internal").upsert({ vendor_slug: body.slug, ...body.fields }, { onConflict: "vendor_slug" });
      if (result.error) throw result.error;
    }
    return json({ success: true }, 200, cors);
  } catch (error) {
    console.error("commercial-agreement request failed", error instanceof Error ? error.name : "Error");
    return json({ error: "Avtalsuppgifterna kunde inte hanteras. Försök igen." }, 400, cors);
  }
});