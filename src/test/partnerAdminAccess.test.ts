import { readFileSync } from "node:fs";
import { createHmac, webcrypto } from "node:crypto";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { describe, expect, it, vi } from "vitest";
import { partnerActionAllowed, partnerReadColumns } from "../../supabase/functions/manage-partners/access";

const source = readFileSync("supabase/functions/manage-partners/index.ts", "utf8")
  .replace(/^import .*;\n/gm, "");
const compiled = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
}).outputText;

async function request(role: string, action: string, options: {
  liveRoles?: string[]; partner?: object; sub?: string; invalidSignature?: boolean;
} = {}) {
  const secret = "test-only-secret";
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(JSON.stringify({ role, sub: options.sub ?? "11111111-1111-4111-8111-111111111111", exp: Math.floor(Date.now() / 1000) + 60 })).toString("base64url");
  const signature = createHmac("sha256", options.invalidSignature ? "wrong" : secret)
    .update(`${header}.${payload}`).digest("base64url");
  let handler: ((req: Request) => Promise<Response>) | undefined;
  const selections: string[] = [];
  const partnerTable = vi.fn();
  const query: any = {
    select: (columns = "*") => { selections.push(columns); return query; },
    eq: () => query, update: () => query,
    order: async () => ({ data: [{ id: "partner", name: "Example" }], error: null }),
    maybeSingle: async () => ({ data: { id: "partner" }, error: null }),
    single: async () => ({ data: { id: "partner" }, error: null }),
  };
  runInNewContext(compiled, {
    serve: (callback: typeof handler) => { handler = callback; },
    createClient: () => ({ from: (table: string) => {
      if (table === "user_roles") return { select: () => ({ eq: async () => ({
        data: (options.liveRoles ?? [role]).map((r) => ({ role: r })), error: null,
      }) }) };
      partnerTable(table);
      return query;
    } }),
    partnerActionAllowed, partnerReadColumns,
    Deno: { env: { get: (name: string) => name === "SUPABASE_SERVICE_ROLE_KEY" ? secret : "https://example.test" } },
    crypto: webcrypto, TextEncoder, Uint8Array, atob, Request, Response,
    console: { log: vi.fn(), error: vi.fn() },
  });
  if (!handler) throw new Error("Handler missing");
  const response = await handler(new Request("https://example.test/partners", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, id: "partner", partner: options.partner, token: `${header}.${payload}.${signature}` }),
  }));
  return { response, selections, partnerTable };
}

describe("Partner private-data boundary", () => {
  for (const action of ["get-full", "get-one", "update"]) {
    it(`keeps editor ${action} restricted to profile columns`, async () => {
      const { response, selections } = await request("editor", action, { partner: { description: "Edited profile" } });
      expect(response.status).toBe(200);
      expect(selections).toEqual([partnerReadColumns("editor")]);
      for (const field of ["admin_contact_email", "invoice_email", "admin_notes", "agreement_notes", "annual_fee", "source_document_text"]) {
        expect(selections[0].split(",")).not.toContain(field);
      }
    });
  }
  for (const action of ["check-admin-session", "get-sales-pitch-segments", "list-contact-blocked-counts", "create", "delete"]) {
    it(`denies editor access to ${action} before querying partners`, async () => {
      const { response, partnerTable } = await request("editor", action);
      expect(response.status).toBe(403);
      expect(partnerTable).not.toHaveBeenCalled();
    });
  }
  it("rejects private edits and future unknown fields", async () => {
    for (const field of ["admin_contact_email", "agreement_signed", "annual_fee", "future_private_field"]) {
      const { response, partnerTable } = await request("editor", "update", { partner: { [field]: "changed" } });
      expect(response.status).toBe(403);
      expect(partnerTable).not.toHaveBeenCalled();
    }
  });
  it("preserves full administrator reads and session validation", async () => {
    expect((await request("admin", "get-full")).selections).toEqual(["*"]);
    expect((await request("admin", "check-admin-session")).response.status).toBe(200);
  });
  it("denies a revoked administrator", async () => {
    const { response, partnerTable } = await request("admin", "get-full", { liveRoles: ["editor"] });
    expect(response.status).toBe(403);
    expect(partnerTable).not.toHaveBeenCalled();
  });
  it("denies a revoked editor", async () => {
    expect((await request("editor", "get-full", { liveRoles: [] })).response.status).toBe(403);
  });
  it("rejects a forged admin claim", async () => {
    const { response, partnerTable } = await request("admin", "get-full", { invalidSignature: true });
    expect(response.status).toBe(401);
    expect(partnerTable).not.toHaveBeenCalled();
  });
});