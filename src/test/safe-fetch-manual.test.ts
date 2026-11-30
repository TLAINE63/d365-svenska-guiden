import { afterEach, expect, it, vi } from "vitest";
import { safeFetch } from "../../supabase/functions/_shared/safe-fetch";

afterEach(() => vi.unstubAllGlobals());

it("returns redirects without following them when the caller validates each destination", async () => {
  vi.stubGlobal("Deno", { resolveDns: vi.fn().mockResolvedValue(["8.8.8.8"]) });
  const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 302, headers: { location: "https://www.linkedin.com/posts/example" } }));
  vi.stubGlobal("fetch", fetchMock);
  const response = await safeFetch("https://lnkd.in/example", {}, 0, false);
  expect(response.status).toBe(302);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});