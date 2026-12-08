import { assertEquals } from "jsr:@std/assert@1";
import { exportAuthOk, exportCors } from "./demandExportAuth.ts";

Deno.test("classification refuses anonymous callers before any private reads", async () => {
  assertEquals(await exportAuthOk(new Request("https://example.test/classify-pages", { method: "POST" })), false);
});

Deno.test("classification accepts the existing export key and refuses wrong keys", async () => {
  const previous = Deno.env.get("DEMAND_EXPORT_KEY");
  const key = "test-only-export-key-32-characters-long";
  Deno.env.set("DEMAND_EXPORT_KEY", key);
  try {
    const request = (value: string) => new Request("https://example.test/classify-pages", {
      method: "POST", headers: { "x-export-key": value },
    });
    assertEquals(await exportAuthOk(request(key)), true);
    assertEquals(await exportAuthOk(request("wrong-key")), false);
    assertEquals(await exportAuthOk(request(key.replace("test", "fake"))), false);
  } finally {
    if (previous === undefined) Deno.env.delete("DEMAND_EXPORT_KEY"); else Deno.env.set("DEMAND_EXPORT_KEY", previous);
  }
});

Deno.test("browser classification requests may carry the export header", () => {
  const cors = exportCors(new Request("https://example.test/classify-pages", { headers: { origin: "https://d365.se" } }));
  assertEquals(cors["Access-Control-Allow-Headers"].split(", ").includes("x-export-key"), true);
});

Deno.test("the export key never counts as an administrator", async () => {
  const { adminAuthOk } = await import("./demandExportAuth.ts");
  const previous = Deno.env.get("DEMAND_EXPORT_KEY");
  const key = "test-only-export-key-32-characters-long";
  Deno.env.set("DEMAND_EXPORT_KEY", key);
  try {
    const request = new Request("https://example.test/manage-page-stages", { method: "POST", headers: { "x-export-key": key } });
    assertEquals(await exportAuthOk(request), true);
    assertEquals(await adminAuthOk(request), false);
    // Exportnyckeln som Bearer-värde är inte heller en adminsession.
    assertEquals(await adminAuthOk(new Request("https://example.test/manage-page-stages", { headers: { authorization: `Bearer ${key}` } })), false);
  } finally {
    if (previous === undefined) Deno.env.delete("DEMAND_EXPORT_KEY"); else Deno.env.set("DEMAND_EXPORT_KEY", previous);
  }
});
