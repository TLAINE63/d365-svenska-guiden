import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { HelmetProvider } from "react-helmet-async";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import NewsletterTokenAction from "../NewsletterTokenAction";

const mocks = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke: mocks.invoke } } }));
vi.mock("@/components/Navbar", () => ({ default: () => null }));
vi.mock("@/components/Footer", () => ({ default: () => null }));
vi.mock("@/components/SEOHead", () => ({ default: () => null }));

const token = "a".repeat(64);
const open = () => render(<HelmetProvider><MemoryRouter initialEntries={[`/nyhetsbrev/avregistrera/?t=${token}`]}><NewsletterTokenAction mode="unsubscribe" /></MemoryRouter></HelmetProvider>);

afterEach(() => { cleanup(); mocks.invoke.mockReset(); });

describe("Avregistreringslänken", () => {
  it("avregistrerar ingen när sidan bara öppnas, till exempel av ett säkerhetsfilter", async () => {
    open();
    expect(await screen.findByRole("button", { name: "Ja, avregistrera mig" })).toBeInTheDocument();
    expect(mocks.invoke).not.toHaveBeenCalled();
  });

  it("avregistrerar först när personen klickar på knappen", async () => {
    mocks.invoke.mockResolvedValue({ error: null });
    open();
    fireEvent.click(await screen.findByRole("button", { name: "Ja, avregistrera mig" }));
    await waitFor(() => expect(mocks.invoke).toHaveBeenCalledWith("newsletter-unsubscribe", { body: { token } }));
    expect(await screen.findByRole("heading", { name: "Du är avregistrerad" })).toBeInTheDocument();
  });
});
