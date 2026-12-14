import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";

const invoke = vi.fn();
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke: (...a: unknown[]) => invoke(...a) } } }));
import RedaktionRegister from "./RedaktionRegister";

const company = (o: Record<string, unknown>) => ({ partner_slug: null, vendor_slug: null, is_partner: false, is_isv: false, partner_sales_status: "ej_kontaktad", isv_sales_status: "ej_kontaktad", website: null, note: null,
  partner_level: null, partner_verified: null, partner_verified_at: null, isv_level: null, isv_verified: null, isv_verified_at: null, ...o });
const none = { partner_newsletter: "saknas", isv_newsletter: "saknas", monthly_report: "saknas" };
const data = {
  companies: [
    company({ id: "c1", name: "Alfa Partner", partner_slug: "alfa", is_partner: true, partner_level: "premium", partner_verified: true, partner_verified_at: "2026-11-01T10:00:00Z", partner_sales_status: "kund" }),
    company({ id: "c2", name: "Beta ISV", vendor_slug: "beta", is_isv: true, isv_level: "basic", isv_sales_status: "dialog" }),
    company({ id: "c3", name: "Gamma AB" }),
  ],
  contacts: [
    { id: "k1", company_id: "c1", contact_name: "Anna Ek", email: "anna@alfa.se", phone: "070-1", title: "VD", linkedin: null, note: null, lists: { ...none, partner_newsletter: "aktiv" } },
    { id: "k2", company_id: "c1", contact_name: "Bo Al", email: "bo@alfa.se", phone: null, title: null, linkedin: null, note: null, lists: { ...none, partner_newsletter: "sparrad" } },
    { id: "k3", company_id: "c2", contact_name: "Cia Ny", email: null, phone: null, title: null, linkedin: null, note: null, lists: none },
  ],
};
const renderRegister = () => render(<MemoryRouter><QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><RedaktionRegister token="t" onSessionExpired={() => {}} /></QueryClientProvider></MemoryRouter>);

describe("RedaktionRegister", () => {
  beforeEach(() => { invoke.mockReset(); invoke.mockResolvedValue({ data, error: null }); });

  it("räknar företag, kontakter och e-post i aktuellt filter", async () => {
    renderRegister();
    expect(await screen.findByTestId("register-count")).toHaveTextContent("3 företag och 3 kontaktpersoner i aktuellt filter, 2 med e-post");
    fireEvent.click(screen.getByRole("button", { name: "ISV:er (1)" }));
    expect(screen.getByTestId("register-count")).toHaveTextContent("1 företag och 1 kontaktpersoner i aktuellt filter, 0 med e-post");
    expect(screen.queryByText("Alfa Partner")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Övriga (1)" }));
    expect(screen.getByText("Gamma AB")).toBeInTheDocument();
  });

  it("låser en lista där personen själv har tackat nej och ändrar bara på klick", async () => {
    renderRegister();
    fireEvent.click(await screen.findByRole("button", { name: /Alfa Partner/ }));
    const rows = screen.getAllByTestId("register-contact");
    expect(within(rows[1]).getByRole("checkbox", { name: /Partnerbrev \(har tackat nej\)/ })).toBeDisabled();
    expect(invoke).toHaveBeenCalledTimes(1);
    fireEvent.click(within(rows[0]).getByRole("checkbox", { name: "Partnerbrev" }));
    await waitFor(() => expect(invoke).toHaveBeenCalledWith("manage-register", { body: { action: "set_list", contact_id: "k1", list: "partner_newsletter", on: false, token: "t" } }));
  });

  it("frågar innan nivån på sajten ändras", async () => {
    renderRegister();
    fireEvent.click(await screen.findByRole("button", { name: /Alfa Partner/ }));
    fireEvent.change(screen.getByLabelText("Nivå på sajten"), { target: { value: "basic" } });
    expect(await screen.findByText(/från Premium till Grundprofil/)).toBeInTheDocument();
    expect(invoke.mock.calls.some(([, o]) => o.body.action === "set_level")).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Fortsätt" }));
    await waitFor(() => expect(invoke).toHaveBeenCalledWith("manage-register", { body: { action: "set_level", id: "c1", role: "partner", level: "basic", token: "t" } }));
  });

  it("lägger till en kontakt med e-post direkt under företaget", async () => {
    renderRegister();
    fireEvent.click(await screen.findByRole("button", { name: /Gamma AB/ }));
    fireEvent.click(screen.getByRole("button", { name: "Ny kontaktperson" }));
    const form = screen.getByTestId("contact-editor");
    expect(form).toHaveAccessibleName("Lägg till kontaktperson hos Gamma AB");
    fireEvent.change(within(form).getByLabelText("Namn"), { target: { value: "Nya Namnet" } });
    fireEvent.change(within(form).getByLabelText("E-post"), { target: { value: "nya@gamma.se" } });
    fireEvent.change(within(form).getByLabelText("Telefon"), { target: { value: "070-123 45 67" } });
    fireEvent.click(within(form).getByRole("button", { name: "Spara kontakt" }));
    await waitFor(() => expect(invoke).toHaveBeenCalledWith("manage-register", { body: {
      action: "save_contact", company_id: "c3", contact_name: "Nya Namnet", email: "nya@gamma.se", phone: "070-123 45 67", title: "", linkedin: "", note: "", token: "t",
    } }));
    await waitFor(() => expect(screen.queryByTestId("contact-editor")).not.toBeInTheDocument());
  });

  it("öppnar e-postfältet för en befintlig kontakt utan att ändra utskickslistor", async () => {
    renderRegister();
    fireEvent.click(await screen.findByRole("button", { name: /Beta ISV/ }));
    const row = screen.getByTestId("register-contact");
    fireEvent.click(within(row).getByRole("button", { name: "Lägg till e-post" }));
    const form = within(row).getByTestId("contact-editor");
    expect(within(form).getByLabelText("E-post")).toHaveFocus();
    fireEvent.change(within(form).getByLabelText("E-post"), { target: { value: "cia@beta.se" } });
    fireEvent.click(within(form).getByRole("button", { name: "Spara kontakt" }));
    await waitFor(() => expect(invoke).toHaveBeenCalledWith("manage-register", { body: {
      action: "save_contact", id: "k3", company_id: "c2", contact_name: "Cia Ny", email: "cia@beta.se", phone: "", title: "", linkedin: "", note: "", token: "t",
    } }));
    expect(invoke.mock.calls.some(([, o]) => o.body.action === "set_list")).toBe(false);
  });

  it("redigerar alla kontakter direkt utan att öppna företagskorten", async () => {
    renderRegister();
    fireEvent.click(await screen.findByRole("button", { name: "Kontaktpersoner (3)" }));
    expect(screen.getAllByTestId("register-contact")).toHaveLength(3);
    expect(screen.queryByRole("button", { name: "Spara företaget" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Ändra Cia Ny" }));
    const form = screen.getByTestId("contact-editor");
    expect(form).toHaveAccessibleName("Ändra kontaktperson hos Beta ISV");
    fireEvent.change(within(form).getByLabelText("E-post"), { target: { value: "cia@beta.se" } });
    fireEvent.change(within(form).getByLabelText("Telefon"), { target: { value: "070-222 33 44" } });
    fireEvent.click(within(form).getByRole("button", { name: "Spara kontakt" }));
    await waitFor(() => expect(invoke).toHaveBeenCalledWith("manage-register", { body: {
      action: "save_contact", id: "k3", company_id: "c2", contact_name: "Cia Ny", email: "cia@beta.se", phone: "070-222 33 44", title: "", linkedin: "", note: "", token: "t",
    } }));
  });
});
