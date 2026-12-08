// Ger en inloggad admin eller redaktör den signerade markeringen för intern trafik.
// Utan giltig, aktuell personalinloggning lämnas ingen markering ut.
import { requestIsEditor } from "../_shared/editorAuth.ts";
import { issueInternalMarker } from "../_shared/internalMarker.ts";

function cors(req: Request): Record<string, string> {
  const o = req.headers.get("origin") || "";
  const ok = o === "https://d365.se" || o === "https://www.d365.se" || /^http:\/\/localhost:\d+$/.test(o) || /^https:\/\/[a-z0-9-]+\.(lovable\.app|lovableproject\.com)$/.test(o);
  return {
    "Access-Control-Allow-Origin": ok ? o : "https://d365.se",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin",
  };
}

Deno.serve(async (req) => {
  const headers = { ...cors(req), "Content-Type": "application/json", "Cache-Control": "no-store" };
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "Metoden stöds inte." }), { status: 405, headers });
  if (!(await requestIsEditor(req))) return new Response(JSON.stringify({ error: "Inte behörig." }), { status: 401, headers });
  try {
    return new Response(JSON.stringify({ marker: await issueInternalMarker() }), { headers });
  } catch {
    return new Response(JSON.stringify({ error: "Något gick fel." }), { status: 500, headers });
  }
});
