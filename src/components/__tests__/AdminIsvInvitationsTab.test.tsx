import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import AdminIsvInvitationsTab from "@/components/AdminIsvInvitationsTab";

vi.mock("@/hooks/useIsvSolutions", () => ({ useIsvVendors: () => ({}) }));

const calls: { url: string; body: any }[] = [];
beforeEach(() => {
  calls.length = 0;
  Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    const body = init?.body ? JSON.parse(String(init.body)) : null;
    calls.push({ url, body });
    const ok = (data: unknown) => ({ ok: true, status: 200, json: async () => data });
    if (url.includes("action=list")) return ok({ invitations: [], submissions: [], vendors: [{ slug: "aritma", name: "Aritma", contact_email: "kontakt@aritma.se", contact_name: null }] });
    if (url.includes("action=create_vendor")) return ok({ vendor: { slug: "nytt-bolag", name: "Nytt Bolag" } });
    return ok({ link: "https://www.d365.se/isv-profil/abc", invitation: {} });
  }));
});

const setup = async () => {
  render(<AdminIsvInvitationsTab token="t" onSessionExpired={() => {}} />);
  await screen.findByText("Inga länkar skapade ännu.");
};

describe("Profileringslänk till en ISV", () => {
  it("känd leverantör: e-posten fylls i och länken gäller hela leverantören", async () => {
    await setup();
    fireEvent.change(screen.getByLabelText("Leverantör"), { target: { value: "aritma" } });
    expect(screen.getByRole("status").textContent).toContain("Aritma finns i registret");
    expect((screen.getByLabelText("Kontaktens e-post") as HTMLInputElement).value).toBe("kontakt@aritma.se");
    fireEvent.click(screen.getByRole("button", { name: "Skapa länk" }));
    await waitFor(() => expect(calls.some((c) => c.url.includes("action=create") && !c.url.includes("create_vendor"))).toBe(true));
    expect(calls.some((c) => c.url.includes("create_vendor"))).toBe(false);
    expect(calls.find((c) => c.url.endsWith("action=create"))!.body).toMatchObject({ scope: "vendor", vendor_slug: "aritma", email: "kontakt@aritma.se" });
  });

  it("okänd leverantör läggs upp först och får sedan länken", async () => {
    await setup();
    fireEvent.change(screen.getByLabelText("Leverantör"), { target: { value: "Nytt Bolag" } });
    expect(screen.getByRole("status").textContent).toContain("finns inte i registret");
    fireEvent.change(screen.getByLabelText("Kontaktens e-post"), { target: { value: "anna@nyttbolag.se" } });
    fireEvent.click(screen.getByRole("button", { name: "Skapa länk" }));
    await waitFor(() => expect(calls.some((c) => c.url.endsWith("action=create"))).toBe(true));
    expect(calls.find((c) => c.url.includes("create_vendor"))!.body).toMatchObject({ name: "Nytt Bolag", contact_email: "anna@nyttbolag.se" });
    expect(calls.find((c) => c.url.endsWith("action=create"))!.body).toMatchObject({ scope: "vendor", vendor_slug: "nytt-bolag" });
  });
});
