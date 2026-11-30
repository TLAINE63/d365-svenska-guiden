import { beforeEach, describe, expect, it, vi } from "vitest";
import { safeFetch } from "../../supabase/functions/_shared/safe-fetch";
import { fetchAktuelltSource, isAllowedSourceUrl } from "../../supabase/functions/manage-aktuellt/source-fetch";

vi.mock("../../supabase/functions/_shared/safe-fetch", () => ({ safeFetch: vi.fn() }));

describe("Aktuellt LinkedIn short links", () => {
  beforeEach(() => vi.resetAllMocks());

  it("accepts HTTPS lnkd.in links", () => {
    expect(isAllowedSourceUrl("https://lnkd.in/example")).toBe(true);
  });

  it("follows a short link to LinkedIn and returns its metadata", async () => {
    vi.mocked(safeFetch)
      .mockResolvedValueOnce(new Response(null, { status: 302, headers: { location: "https://www.linkedin.com/posts/example" } }))
      .mockResolvedValueOnce(new Response('<meta property="og:title" content="Test post">'));
    const response = await fetchAktuelltSource("https://lnkd.in/example");
    expect(await response.text()).toContain('content="Test post"');
    expect(safeFetch).toHaveBeenNthCalledWith(2, "https://www.linkedin.com/posts/example", {}, 0, false);
  });

  it("blocks a short link redirect to an unapproved or private destination before fetching it", async () => {
    for (const location of ["https://example.com/post", "https://127.0.0.1/", "http://www.linkedin.com/post", "https://linkedin.com.evil.example/post"]) {
      vi.mocked(safeFetch).mockReset();
      vi.mocked(safeFetch).mockResolvedValueOnce(new Response(null, { status: 302, headers: { location } }));
      await expect(fetchAktuelltSource("https://lnkd.in/example")).rejects.toThrow("stöds inte");
      expect(safeFetch).toHaveBeenCalledTimes(1);
    }
  });

  it("rejects short-link lookalikes, credentials and non-HTTPS URLs", () => {
    for (const url of ["https://lnkd.in.evil.example/x", "https://evil.lnkd.in/x", "http://lnkd.in/x", "https://user:pass@lnkd.in/x", "https://lnkd.in:8080/x"]) {
      expect(isAllowedSourceUrl(url)).toBe(false);
    }
  });

  it("stops redirect loops", async () => {
    vi.mocked(safeFetch).mockImplementation(async () => new Response(null, { status: 302, headers: { location: "/loop" } }));
    await expect(fetchAktuelltSource("https://lnkd.in/example")).rejects.toThrow("För många omdirigeringar");
    expect(safeFetch).toHaveBeenCalledTimes(6);
  });
});