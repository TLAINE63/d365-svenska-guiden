// Miljonfrågan: Redaktionens hantering av frågor och grundbilder (admin och redaktör).
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
import { getCorsHeaders } from "../_shared/cors.ts";
import { requestIsEditor } from "../_shared/editorAuth.ts";
import { checkImageUpload, decodeBase64 } from "../_shared/imageUpload.ts";
import { MF_CATEGORY_VALUES, MF_LIMITS, MF_LINK_KINDS, MF_MAX_LINKS, MF_STATUSES, mfInternalPath, mfSlugify } from "../_shared/miljonfragan.ts";

const IMAGE_BUCKET = "partner-documents";
const IMAGE_PREFIX = "miljonfragan";

const OG_SIZE = { width: 1200, height: 627 };
const ogPath = (id: string) => `${IMAGE_PREFIX}/og/${id}.jpg`;
/** Bildens mått enligt JPEG-filens egen ramrubrik, eller null när den saknas. */
function jpegSize(b: Uint8Array): { width: number; height: number } | null {
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) return null;
    const marker = b[i + 1];
    if (marker === 0xff) { i++; continue; }
    const length = (b[i + 2] << 8) | b[i + 3];
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: (b[i + 5] << 8) | b[i + 6], width: (b[i + 7] << 8) | b[i + 8] };
    }
    if (length < 2) return null;
    i += 2 + length;
  }
  return null;
}

const optionalText = (max: number) => z.string().trim().max(max).optional().nullable();
const internalPath = z.string().max(600).transform((value, ctx) => {
  const path = mfInternalPath(value);
  if (!path) { ctx.addIssue({ code: z.ZodIssueCode.custom, message: "path" }); return z.NEVER; }
  return path;
});
const ANSWER_LABEL: Record<string, string> = { answer_a: "Svar A", answer_b: "Svar B", answer_c: "Svar C", answer_d: "Svar D" };
/** Pekar ut det första fältet som stoppar sparandet, i redaktörens ord. */
function fieldError(issue: z.ZodIssue): string {
  const [field, index, sub] = issue.path;
  if (field === "question") return `Frågeställningen är för lång. Den får vara högst ${MF_LIMITS.question} tecken.`;
  if (typeof field === "string" && ANSWER_LABEL[field]) return `${ANSWER_LABEL[field]} är för långt. Ett svar får vara högst ${MF_LIMITS.answer} tecken.`;
  if (field === "related_links") {
    if (typeof index !== "number") return `Välj högst ${MF_MAX_LINKS} fördjupningslänkar.`;
    const row = `Fördjupningslänk ${index + 1}`;
    if (sub === "path") return `${row}: adressen ska vara en sida på d365.se, till exempel /kostnad/.`;
    if (sub === "label") return `${row}: rubriken saknas eller är längre än 80 tecken.`;
    if (sub === "text") return `${row}: beskrivningen får vara högst 160 tecken.`;
    return `${row}: kontrollera fälten.`;
  }
  if (field === "next_step") {
    if (index === "path") return "Rekommenderat nästa steg: adressen ska vara en sida på d365.se, till exempel /second-opinion/.";
    if (index === "title") return "Rekommenderat nästa steg: rubriken saknas eller är längre än 120 tecken.";
    if (index === "label") return "Rekommenderat nästa steg: knapptexten saknas eller är längre än 60 tecken.";
    return "Rekommenderat nästa steg: texten får vara högst 300 tecken.";
  }
  if (field === "advice") return "Mitt råd får vara högst 300 tecken.";
  if (field === "comment") return "Thomas reflekterar får vara högst 8 000 tecken.";
  if (field === "seo_title") return "SEO-titeln får vara högst 70 tecken.";
  if (field === "seo_description") return "SEO-beskrivningen får vara högst 160 tecken.";
  if (field === "linkedin_text") return "LinkedIn-texten får vara högst 3 000 tecken.";
  return "Kontrollera fälten och försök igen.";
}
const questionSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().trim().max(80).optional().nullable(),
  internal_title: z.string().trim().max(200).default(""),
  question: z.string().trim().max(MF_LIMITS.question).default(""),
  answer_a: z.string().trim().max(MF_LIMITS.answer).default(""),
  answer_b: z.string().trim().max(MF_LIMITS.answer).default(""),
  answer_c: z.string().trim().max(MF_LIMITS.answer).default(""),
  answer_d: z.string().trim().max(MF_LIMITS.answer).default(""),
  category: z.enum(MF_CATEGORY_VALUES),
  image_id: z.string().uuid().optional().nullable(),
  published_at: z.string().datetime({ offset: true }).optional().nullable(),
  comment: optionalText(8000),
  comment_published: z.boolean().default(false),
  linkedin_text: optionalText(3000),
  advice: optionalText(300),
  // Bara länkar till sidor på d365.se; hela d365.se-adresser görs om till sökvägar.
  related_links: z.array(z.object({
    kind: z.enum(MF_LINK_KINDS).optional().nullable(),
    label: z.string().trim().min(1).max(80),
    text: optionalText(160),
    path: internalPath,
  })).max(MF_MAX_LINKS).default([]),
  next_step: z.object({
    title: z.string().trim().min(1).max(120),
    text: optionalText(300),
    label: z.string().trim().min(1).max(60),
    path: internalPath,
  }).optional().nullable(),
  seo_title: optionalText(70),
  seo_description: optionalText(160),
});
const imageSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(80),
  focus_x: z.coerce.number().int().min(0).max(100),
  focus_y: z.coerce.number().int().min(0).max(100),
});

const friendly = (error: { code?: string; message?: string } | null, fallback: string): string => {
  const message = error?.message || "";
  if (/MF_LOCKED/.test(message)) return "Frågan har redan fått röster. Frågeställning och svarsalternativ kan inte ändras; duplicera frågan i stället.";
  if (/MF_SLUG/.test(message)) return "Adressen till en fråga som har varit publicerad kan inte ändras, eftersom delade länkar då slutar fungera.";
  if (/MF_INCOMPLETE/.test(message)) return "Fyll i frågeställningen och alla fyra svarsalternativ innan frågan publiceras.";
  if (error?.code === "23505") return "Adressen används redan av en annan fråga.";
  if (error?.code === "23503") return "Bilden används av en fråga. Byt bild på frågan först.";
  return fallback;
};

Deno.serve(async (req) => {
  const cors = getCorsHeaders(req);
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
    status, headers: { ...cors, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (!(await requestIsEditor(req))) return json({ error: "Unauthorized" }, 401);

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const action = new URL(req.url).searchParams.get("action") || "list";

  try {
    if (action === "list" && req.method === "GET") {
      const [questions, images, counts, stats] = await Promise.all([
        db.from("miljonfragor").select("*").order("sort_order", { ascending: true }).order("number", { ascending: true }),
        db.from("miljonfraga_images").select("*").order("created_at", { ascending: true }),
        db.rpc("miljonfraga_vote_counts", { _question: null }),
        db.rpc("miljonfraga_editor_stats"),
      ]);
      if (questions.error || images.error || counts.error) return json({ error: "Kunde inte hämta Miljonfrågan." }, 500);
      if (stats.error) console.error("miljonfraga_editor_stats error:", stats.error);
      const byQuestion = new Map<string, Record<string, number>>();
      for (const row of counts.data || []) {
        const entry = byQuestion.get(row.question_id) || { A: 0, B: 0, C: 0, D: 0 };
        entry[row.choice] = Number(row.votes) || 0;
        byQuestion.set(row.question_id, entry);
      }
      return json({
        questions: (questions.data || []).map((q) => ({ ...q, counts: byQuestion.get(q.id) || { A: 0, B: 0, C: 0, D: 0 } })),
        images: images.data || [],
        stats: stats.error ? [] : (stats.data || []),
        stats_error: Boolean(stats.error),
      });
    }

    if (req.method !== "POST") return json({ error: "Unknown action" }, 404);
    const body = await req.json();

    if (action === "reorder") {
      const parsed = z.object({ ids: z.array(z.string().uuid()).min(1).max(1000) }).safeParse(body);
      if (!parsed.success || new Set(parsed.data.ids).size !== parsed.data.ids.length) return json({ error: "Kontrollera frågornas ordning." }, 400);
      const { error } = await db.rpc("miljonfraga_reorder", { _ids: parsed.data.ids });
      if (error) return json({ error: "Ordningen kunde inte sparas. Ladda om frågebiblioteket och försök igen." }, 400);
      return json({ ok: true });
    }

    if (action === "save") {
      const parsed = questionSchema.safeParse(body);
      if (!parsed.success) {
        return json({ error: fieldError(parsed.error.issues[0]) }, 400);
      }
      const { id, slug, ...fields } = parsed.data;
      const cleanSlug = mfSlugify(slug || fields.question || fields.internal_title);
      if (!cleanSlug) return json({ error: "Skriv en frågeställning eller en adress." }, 400);
      // Publiceringsdatumet ändras bara när redaktören har ändrat det; annars behålls tidpunkten.
      const { published_at, ...rest } = fields;
      const payload = {
        ...rest,
        slug: cleanSlug,
        image_id: fields.image_id || null,
        ...(published_at !== undefined || !id ? { published_at: published_at || null } : {}),
        comment: fields.comment || null,
        comment_published: Boolean(fields.comment) && fields.comment_published,
        advice: fields.advice || null,
        next_step: fields.next_step || null,
        linkedin_text: fields.linkedin_text || null,
        seo_title: fields.seo_title || null,
        seo_description: fields.seo_description || null,
      };
      const query = id
        ? db.from("miljonfragor").update(payload).eq("id", id).select().single()
        : db.from("miljonfragor").insert(payload).select().single();
      const { data, error } = await query;
      if (error) return json({ error: friendly(error, "Kunde inte spara frågan.") }, 400);
      return json({ ok: true, question: data });
    }

    if (action === "status") {
      const { id, status } = z.object({ id: z.string().uuid(), status: z.enum(MF_STATUSES) }).parse(body);
      const { data, error } = await db.from("miljonfragor").update({ status }).eq("id", id).select().single();
      if (error) return json({ error: friendly(error, "Kunde inte ändra status.") }, 400);
      return json({ ok: true, question: data });
    }

    if (action === "voting") {
      const { id, open } = z.object({ id: z.string().uuid(), open: z.boolean() }).parse(body);
      const { data, error } = await db.from("miljonfragor").update({ voting_open: open }).eq("id", id).select().single();
      if (error) return json({ error: "Kunde inte ändra omröstningen." }, 400);
      return json({ ok: true, question: data });
    }

    if (action === "duplicate") {
      const { id } = z.object({ id: z.string().uuid() }).parse(body);
      const { data: source, error: readError } = await db.from("miljonfragor").select("*").eq("id", id).single();
      if (readError || !source) return json({ error: "Frågan finns inte." }, 404);
      const { data, error } = await db.from("miljonfragor").insert({
        slug: `${String(source.slug).slice(0, 68).replace(/-+$/, "")}-kopia-${crypto.randomUUID().slice(0, 4)}`,
        internal_title: `${source.internal_title || source.question} (kopia)`.slice(0, 200),
        question: source.question, answer_a: source.answer_a, answer_b: source.answer_b,
        answer_c: source.answer_c, answer_d: source.answer_d, category: source.category,
        image_id: source.image_id, related_links: source.related_links, next_step: source.next_step, linkedin_text: source.linkedin_text,
        status: "utkast",
      }).select().single();
      if (error) return json({ error: friendly(error, "Kunde inte duplicera frågan.") }, 400);
      return json({ ok: true, question: data });
    }

    // Tar bort de röster som finns just nu, till exempel egna teströster före lansering. Senare röster berörs inte.
    if (action === "reset-votes") {
      const { id } = z.object({ id: z.string().uuid() }).parse(body);
      const { count, error } = await db.from("miljonfraga_votes").delete({ count: "exact" })
        .eq("question_id", id).lte("created_at", new Date().toISOString());
      if (error) return json({ error: "Rösterna kunde inte nollställas." }, 400);
      return json({ ok: true, removed: count || 0 });
    }

    if (action === "delete") {
      const { id } = z.object({ id: z.string().uuid() }).parse(body);
      const { count } = await db.from("miljonfraga_votes").select("id", { count: "exact", head: true }).eq("question_id", id);
      if (count) return json({ error: "Frågan har röster och kan inte tas bort. Arkivera den i stället." }, 400);
      const { data: gone, error } = await db.from("miljonfragor").delete().eq("id", id).eq("status", "utkast").select("id");
      if (error) return json({ error: "Kunde inte ta bort frågan." }, 400);
      // Länkbilden tas bara bort när utkastet verkligen togs bort; en publicerad fråga behåller sin.
      if (gone?.length) await db.storage.from(IMAGE_BUCKET).remove([ogPath(id)]);
      return json({ ok: true });
    }

    if (action === "upload-image") {
      const { name, data_base64, content_type } = z.object({
        name: z.string().trim().min(1).max(80), data_base64: z.string().min(1), content_type: z.string().max(40),
      }).parse(body);
      const bytes = decodeBase64(data_base64);
      if (!bytes) return json({ error: "Bilden gick inte att läsa." }, 400);
      const image = checkImageUpload(bytes, content_type, { allow: ["png", "jpg", "webp"], maxBytes: 8 * 1024 * 1024 });
      if (!image.ok) return json({ error: image.error }, 400);
      const path = `${IMAGE_PREFIX}/${crypto.randomUUID()}.${image.kind}`;
      const { error: uploadError } = await db.storage.from(IMAGE_BUCKET)
        .upload(path, bytes, { contentType: image.contentType, cacheControl: "31536000", upsert: false });
      if (uploadError) return json({ error: "Bilden kunde inte sparas." }, 400);
      const { data: pub } = db.storage.from(IMAGE_BUCKET).getPublicUrl(path);
      const { data, error } = await db.from("miljonfraga_images").insert({ name, url: pub.publicUrl }).select().single();
      if (error) return json({ error: "Bilden kunde inte sparas." }, 400);
      return json({ ok: true, image: data });
    }

    // Länkbilden (1200 x 627) ritas i Redaktionen av frågans sparade uppgifter. Adressen är densamma för frågan
    // varje gång, så att redan publicerade sidor aldrig pekar på en bild som har tagits bort.
    if (action === "save-og-image") {
      const parsed = z.object({ id: z.string().uuid(), data_base64: z.string().min(1).max(2_800_000) }).safeParse(body);
      if (!parsed.success) return json({ error: "Länkbilden kunde inte läsas." }, 400);
      const bytes = decodeBase64(parsed.data.data_base64);
      if (!bytes) return json({ error: "Länkbilden kunde inte läsas." }, 400);
      const image = checkImageUpload(bytes, "image/jpeg", { allow: ["jpg"], maxBytes: 2 * 1024 * 1024 });
      if (!image.ok) return json({ error: image.error }, 400);
      const size = jpegSize(bytes);
      if (!size || size.width !== OG_SIZE.width || size.height !== OG_SIZE.height) {
        return json({ error: `Länkbilden ska vara ${OG_SIZE.width} x ${OG_SIZE.height} px.` }, 400);
      }
      const { data: exists } = await db.from("miljonfragor").select("id").eq("id", parsed.data.id).maybeSingle();
      if (!exists) return json({ error: "Frågan finns inte." }, 404);
      const path = ogPath(parsed.data.id);
      const { error: uploadError } = await db.storage.from(IMAGE_BUCKET)
        .upload(path, bytes, { contentType: image.contentType, cacheControl: "3600", upsert: true });
      if (uploadError) return json({ error: "Länkbilden kunde inte sparas." }, 400);
      const { data: pub } = db.storage.from(IMAGE_BUCKET).getPublicUrl(path);
      const { data, error } = await db.from("miljonfragor").update({ og_image_url: `${pub.publicUrl}?v=${Date.now()}` })
        .eq("id", parsed.data.id).select().single();
      if (error) return json({ error: "Länkbilden kunde inte sparas." }, 400);
      return json({ ok: true, question: data });
    }

    if (action === "save-image") {
      const parsed = imageSchema.safeParse(body);
      if (!parsed.success) return json({ error: "Ange ett namn på bilden." }, 400);
      const { id, ...fields } = parsed.data;
      const { data, error } = await db.from("miljonfraga_images").update(fields).eq("id", id).select().single();
      if (error) return json({ error: "Kunde inte spara bilden." }, 400);
      return json({ ok: true, image: data });
    }

    if (action === "delete-image") {
      const { id } = z.object({ id: z.string().uuid() }).parse(body);
      const { error } = await db.from("miljonfraga_images").delete().eq("id", id);
      if (error) return json({ error: friendly(error, "Kunde inte ta bort bilden.") }, 400);
      return json({ ok: true });
    }

    return json({ error: "Unknown action" }, 404);
  } catch {
    return json({ error: "Förfrågan kunde inte genomföras." }, 400);
  }
});
