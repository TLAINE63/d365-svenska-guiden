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
