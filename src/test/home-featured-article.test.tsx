import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import HomeFeaturedArticle from "@/components/home/HomeFeaturedArticle";

const { filters, result } = vi.hoisted(() => ({ filters: vi.fn(), result: { data: null as unknown } }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => {
  const query = { select: () => query, eq: (key: string, value: unknown) => { filters(key, value); return query; }, not: () => query, maybeSingle: async () => ({ data: result.data, error: null }) };
  return query;
} } }));
afterEach(() => { cleanup(); filters.mockClear(); result.data = null; });
function mount() {
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter><HomeFeaturedArticle /></MemoryRouter></QueryClientProvider>);
}
describe("startsidan lyfter bara en tillgänglig publicerad artikel", () => {
  it("hämtar med publiceringskrav och länkar till hela artikeln", async () => {
    result.data = { id: "article", slug: "dynamics-365-ai-agenter-2027", title: "AI-agenter inför 2027", description: "Analys", published_at: "2026-12-16", reading_time_minutes: 12 };
    mount();
    const link = await screen.findByRole("link", { name: "Läs analysen" });
    expect(link).toHaveAttribute("href", "/artiklar/dynamics-365-ai-agenter-2027/");
    expect(filters).toHaveBeenCalledWith("is_published", true);
  });
  it("visar ingen huvudnyhet när artikeln inte är tillgänglig", async () => {
    mount();
    await vi.waitFor(() => expect(filters).toHaveBeenCalledWith("is_published", true));
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });
});