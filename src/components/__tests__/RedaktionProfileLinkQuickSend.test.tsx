import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import RedaktionProfileLinkQuickSend from "@/components/RedaktionProfileLinkQuickSend";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), message: vi.fn() } }));

const partners = [
  { id: "p1", slug: "nab-solutions", name: "NAB Solutions", is_featured: true, admin_contact_email: "kontakt@nab.se", admin_contact_name: "Anna" },
  { id: "p2", slug: "grundpartner", name: "Grundpartner", is_featured: false, hide_basic_card: false, email: "info@grundpartner.se" },
];
const calls: { url: string; body: Record<string, unknown> | null }[] = [];

beforeEach(() => {
  calls.length = 0;
  Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
  vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const body = init?.body ? JSON.parse(String(init.body)) : null;
    calls.push({ url, body });
    const ok = (data: unknown) => ({ ok: true, status: 200, json: async () => data });
    if (url.includes("manage-isv-invitations") && url.includes("action=list")) {
      return ok({ vendors: [{ slug: "aritma", name: "Aritma", contact_email: "hej@aritma.se" }] });
    }
    if (url.includes("action=create_vendor")) {
      return ok({ vendor: { slug: body?.partner_slug === "nab-solutions" ? "smartapps" : "ny-isv", name: body?.name } });
    }
    if (url.includes("manage-isv-invitations") && url.includes("action=create")) {
      return ok({ link: "https://www.d365.se/isv-profil/test", invitation: {} });
    }
    return ok({ link: "https://www.d365.se/partner-update/test", invitation: { token: "test" }, emailSent: true });
  }));
});

function setup() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <RedaktionProfileLinkQuickSend token="test" partners={partners} isAdmin onSessionExpired={() => {}} />
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Skicka profileringslänk" }));
}

describe("Redaktionens gemensamma profileringslänk", () => {
  it("skapar och mejlar en helt ny partner utan befintlig partnerpost", async () => {
    setup();
    fireEvent.change(screen.getByLabelText("Partnernamn"), { target: { value: "Ny Partner AB" } });
    fireEvent.change(screen.getByLabelText("Kontaktens e-post"), { target: { value: "kontakt@nypartner.se" } });
    fireEvent.click(screen.getByRole("button", { name: "Skicka länk" }));

    await waitFor(() => expect(calls.some((call) => call.url.includes("partner-invitations") && call.url.includes("action=create"))).toBe(true));
    expect(calls.find((call) => call.url.includes("partner-invitations"))!.body).toMatchObject({
      partner_name: "Ny Partner AB",
      partner_id: null,
      email: "kontakt@nypartner.se",
      send_email: true,
    });
    expect(await screen.findByText("Profileringslänken är skickad")).toBeInTheDocument();
  });

  it("lägger upp en ny ISV och skickar länk för hela leverantören", async () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: /ISV Leverantör/ }));
    fireEvent.change(screen.getByLabelText("Leverantörens namn"), { target: { value: "Ny ISV" } });
    fireEvent.change(screen.getByLabelText("Kontaktens e-post"), { target: { value: "hej@nyisv.se" } });
    fireEvent.click(screen.getByRole("button", { name: "Skicka länk" }));

    await waitFor(() => expect(calls.some((call) => call.url.endsWith("action=create"))).toBe(true));
    expect(calls.find((call) => call.url.includes("create_vendor"))!.body).toMatchObject({ name: "Ny ISV", contact_email: "hej@nyisv.se" });
    expect(calls.find((call) => call.url.endsWith("action=create"))!.body).toMatchObject({ scope: "vendor", vendor_slug: "ny-isv", send_email: true });
  });

  it("kopplar en Premiumpartners appvarumärke till partnern", async () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: /Partner med appar/ }));
    expect(screen.getByLabelText("Premiumpartner")).not.toHaveTextContent("Grundpartner");
    fireEvent.change(screen.getByLabelText("Premiumpartner"), { target: { value: "p1" } });
    fireEvent.change(screen.getByLabelText("Appvarumärke eller leverantörsnamn"), { target: { value: "SmartApps" } });
    fireEvent.click(screen.getByRole("button", { name: "Skicka länk" }));

    await waitFor(() => expect(calls.some((call) => call.url.endsWith("action=create"))).toBe(true));
    expect(calls.find((call) => call.url.includes("create_vendor"))!.body).toMatchObject({
      name: "SmartApps",
      partner_slug: "nab-solutions",
      contact_email: "kontakt@nab.se",
      contact_name: "Anna",
    });
    expect(calls.find((call) => call.url.endsWith("action=create"))!.body).toMatchObject({ vendor_slug: "smartapps" });
  });
});
