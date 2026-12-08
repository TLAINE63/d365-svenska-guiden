import { assertEquals } from "jsr:@std/assert@1";
import { internalMarkerOk, issueInternalMarker } from "./internalMarker.ts";

Deno.test("bara en äkta, ej utgången markering godtas", async () => {
  const previous = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "test-only-secret");
  try {
    const marker = await issueInternalMarker();
    assertEquals(await internalMarkerOk(marker), true);
    // Det som en besökare själv kan skicka ger aldrig intern märkning.
    for (const forged of [true, "1", "true", 1, null, undefined, "", `v1.1900000000.${"a".repeat(64)}`, marker.slice(0, -1) + (marker.endsWith("0") ? "1" : "0")]) {
      assertEquals(await internalMarkerOk(forged), false);
    }
    // Ändrat slutdatum ogiltigförklarar signaturen, och en utgången markering godtas inte.
    const [v, exp, sig] = marker.split(".");
    assertEquals(await internalMarkerOk(`${v}.${Number(exp) + 1}.${sig}`), false);
    assertEquals(await internalMarkerOk(marker, Date.now() + 366 * 86400_000), false);
    // En markering signerad med en annan nyckel godtas inte.
    Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "other-secret");
    assertEquals(await internalMarkerOk(marker), false);
  } finally {
    if (previous === undefined) Deno.env.delete("SUPABASE_SERVICE_ROLE_KEY"); else Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", previous);
  }
});
