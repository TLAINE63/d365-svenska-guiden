import { describe, it, expect } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { afterEach } from "vitest";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import RedirectTo from "@/components/RedirectTo";
import { LEGACY_REDIRECTS, buildRedirectHtml } from "@/lib/legacy-redirects";

afterEach(cleanup);
const aliases = ["/behovsguide", "/behovsguiden"];
function LocationProbe() {
  const { pathname, search, hash } = useLocation();
  return <output data-testid="destination">{pathname + search + hash}</output>;
}

describe("Behovsguiden shareable aliases", () => {
  it.each(aliases)("%s preserves functional context in client navigation", (alias) => {
    render(<MemoryRouter initialEntries={[`${alias}/?bransch=tillverkning#guide-start-h`]}>
      <Routes>
        <Route path={alias} element={<RedirectTo to="/kom-igang/" />} />
        <Route path="/kom-igang/" element={<LocationProbe />} />
      </Routes>
    </MemoryRouter>);
    expect(screen.getByTestId("destination").textContent).toBe("/kom-igang/?bransch=tillverkning#guide-start-h");
  });

  it.each(aliases)("%s emits a noindex static redirect to the same canonical guide", (alias) => {
    const redirect = LEGACY_REDIRECTS.find(({ from }) => from === alias);
    expect(redirect).toEqual({ from: alias, to: "/kom-igang/", intendedStatus: 301, keepQuery: true });
    const html = buildRedirectHtml(redirect!);
    expect(html).toContain('<link rel="canonical" href="https://d365.se/kom-igang/" />');
    expect(html).toContain('<meta name="robots" content="noindex,follow" />');
    expect(html).toContain('window.location.replace("/kom-igang/" + window.location.search + window.location.hash)');
  });
});