import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import IsvContactQuickList from "./IsvContactQuickList";
import type { CampaignRow } from "@/lib/isvOffer";

const row = (slug: string, name: string, extra: Partial<CampaignRow> = {}): CampaignRow => ({ vendor_slug: slug, vendor_name: name, website: null, logo_url: null, presence_active: false, contact: null, offer: null, products: [{ id: `${slug}-p`, name: "Produkt", category: "Finance", apps: [], geo: [], short_description: null }], ...extra });
const rows = [row("acme", "Acme"), row("beta", "Beta", { contact: { name: "Bo Ek", email: "bo@beta.se", source: "Leverantörskontakt" }, extra_contacts: [{ id: "11111111-1111-4111-8111-111111111111", name: "Eva Al", email: "eva@beta.se", title: null, linkedin: null }] })];

describe("Snabbregistrering av ISV-kontakter", () => {
  it("visar ej klara först och sparar raden direkt när man lämnar den", async () => {
    const call = vi.fn().mockResolvedValue({ ok: true }); const onChanged = vi.fn();
    render(<IsvContactQuickList rows={rows} call={call} onChanged={onChanged} />);
    expect(screen.getByText("1 av 2 leverantörer är klara.")).toBeInTheDocument();
    expect(screen.queryByLabelText("E-post för Beta")).toBeNull();
    fireEvent.change(screen.getByLabelText("Namn för Acme"), { target: { value: " Anna Berg " } });
    fireEvent.change(screen.getByLabelText("E-post för Acme"), { target: { value: "Anna@Acme.se" } });
    fireEvent.change(screen.getByLabelText("LinkedIn för Acme"), { target: { value: "www.linkedin.com/in/anna" } });
    fireEvent.blur(screen.getByLabelText("LinkedIn för Acme"));
    await waitFor(() => expect(call).toHaveBeenCalledWith({ action: "save_contact", vendor_slug: "acme", contact_name: "Anna Berg", contact_email: "anna@acme.se", contact_title: "", contact_linkedin: "https://www.linkedin.com/in/anna" }));
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    expect(await screen.findByText("Sparat")).toBeInTheDocument();
  });

  it("sparar inte en ogiltig e-postadress", async () => {
    const call = vi.fn();
    render(<IsvContactQuickList rows={rows} call={call} onChanged={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("E-post för Acme"), { target: { value: "anna(at)acme.se" } });
    fireEvent.blur(screen.getByLabelText("E-post för Acme"));
    expect(await screen.findByRole("alert")).toHaveTextContent("E-postadressen ser inte rätt ut.");
    expect(call).not.toHaveBeenCalled();
  });

  it("lägger till ytterligare en kontakt på samma leverantör", async () => {
    const call = vi.fn().mockResolvedValue({ ok: true });
    render(<IsvContactQuickList rows={rows} call={call} onChanged={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Klara (1)" }));
    const beta = document.querySelector('[data-contact-row="beta"]') as HTMLElement;
    expect(within(beta).getAllByLabelText("E-post för Beta").map((i) => (i as HTMLInputElement).value)).toEqual(["bo@beta.se", "eva@beta.se"]);
    fireEvent.click(within(beta).getByRole("button", { name: "Fler kontakter hos Beta" }));
    const emails = within(beta).getAllByLabelText("E-post för Beta");
    fireEvent.change(emails[2], { target: { value: "kim@beta.se" } });
    fireEvent.blur(emails[2]);
    await waitFor(() => expect(call).toHaveBeenCalledWith({ action: "save_extra_contact", vendor_slug: "beta", contact_name: "", contact_email: "kim@beta.se", contact_title: "", contact_linkedin: "" }));
  });

  it("en person ur kontaktregistret blir kontakt först när man väljer Lägg till", async () => {
    const call = vi.fn().mockResolvedValue({ ok: true });
    render(<IsvContactQuickList rows={[row("acme", "Acme", { register_contacts: [{ id: "r1", name: "Ida Ny", email: "ida@acme.se", phone: "070-1" }] })]} call={call} onChanged={vi.fn()} />);
    expect(screen.getByText("Ida Ny · ida@acme.se · 070-1")).toBeInTheDocument();
    expect(call).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Lägg till Ida Ny som kontakt hos Acme" }));
    await waitFor(() => expect(call).toHaveBeenCalledWith({ action: "save_contact", vendor_slug: "acme", contact_name: "Ida Ny", contact_email: "ida@acme.se" }));
  });
});
