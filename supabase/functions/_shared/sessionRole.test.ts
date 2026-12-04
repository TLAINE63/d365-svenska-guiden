import { assertEquals } from "jsr:@std/assert@1";
import { roleStillGranted, sessionRoleIsCurrent } from "./sessionRole.ts";

Deno.test("an editor token stops working once the editor role is removed", () => {
  assertEquals(roleStillGranted("editor", []), false);
  assertEquals(roleStillGranted("editor", ["editor"]), true);
  assertEquals(roleStillGranted("editor", ["admin"]), true);
});

Deno.test("an admin token needs the admin role, not just editor", () => {
  assertEquals(roleStillGranted("admin", ["editor"]), false);
  assertEquals(roleStillGranted("admin", ["admin"]), true);
});

Deno.test("a token with a malformed user id is refused", async () => {
  assertEquals(await sessionRoleIsCurrent({ sub: "x' or 1=1", role: "editor" }), false);
});

Deno.test("a token without a user id has no role record to check", async () => {
  assertEquals(await sessionRoleIsCurrent({ role: "admin" }), true);
});

Deno.test("partner report access rejects legacy tokens without a personal user", async () => {
  assertEquals(await sessionRoleIsCurrent({ role: "admin" }, true), false);
  assertEquals(await sessionRoleIsCurrent({ role: "admin", sub: null }, true), false);
});

Deno.test("personal report access rechecks current roles and fails closed", async () => {
  const originalFetch = globalThis.fetch;
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  Deno.env.set("SUPABASE_URL", "https://example.test");
  Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "test-key");
  const payload = { role: "admin", sub: "11111111-1111-4111-8111-111111111111" };
  try {
    globalThis.fetch = async () => Response.json([{ role: "admin" }]);
    assertEquals(await sessionRoleIsCurrent(payload, true), true);
    globalThis.fetch = async () => Response.json([{ role: "editor" }]);
    assertEquals(await sessionRoleIsCurrent(payload, true), false);
    globalThis.fetch = async () => Response.json([], { status: 503 });
    assertEquals(await sessionRoleIsCurrent(payload, true), false);
  } finally {
    globalThis.fetch = originalFetch;
    if (url === undefined) Deno.env.delete("SUPABASE_URL"); else Deno.env.set("SUPABASE_URL", url);
    if (key === undefined) Deno.env.delete("SUPABASE_SERVICE_ROLE_KEY"); else Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", key);
  }
});
