import { lazy, Suspense } from "react";
import { render, screen, waitFor, cleanup } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ChunkErrorBoundary from "@/components/ChunkErrorBoundary";

describe("non-critical shell load isolation", () => {
  beforeEach(() => {
    // A prior recovery attempt must not cause a reload loop on persistent failure.
    sessionStorage.setItem("chunk-reload", String(Date.now()));
    sessionStorage.setItem("boundary-reload", String(Date.now()));
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    sessionStorage.clear();
  });

  it.each([
    "Failed to fetch dynamically imported module: /assets/AiChatBubble-old.js",
    "Importing a module script failed",
    "Unexpected chat rendering error",
  ])("preserves the page after a deferred failure: %s", async (message) => {
    const load = vi.fn().mockRejectedValue(new Error(message));
    const Deferred = lazy(load);
    render(<>
      <main>Page content</main>
      <ChunkErrorBoundary fallback={null}>
        <Suspense fallback={null}><Deferred /></Suspense>
      </ChunkErrorBoundary>
    </>);
    await waitFor(() => expect(console.error).toHaveBeenCalled());
    expect(load).toHaveBeenCalledOnce();
    expect(screen.getByRole("main")).toHaveTextContent("Page content");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("retains the existing recovery controls for a failed main page", async () => {
    const Page = lazy(() => Promise.reject(new Error("Failed to fetch dynamically imported module")));
    render(<ChunkErrorBoundary><Suspense fallback={null}><Page /></Suspense></ChunkErrorBoundary>);
    expect(await screen.findByRole("button", { name: "Ladda om sidan" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Till startsidan" })).toBeVisible();
  });
});