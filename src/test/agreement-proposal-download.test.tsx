import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import RedaktionAgreementProposal from "@/components/RedaktionAgreementProposal";
import { generateAgreementProposalPdf, proposalDownloadError } from "@/utils/agreementProposal";
import { toast } from "sonner";

vi.mock("@/utils/agreementProposal", async (original) => ({
  ...await original<typeof import("@/utils/agreementProposal")>(),
  generateAgreementProposalPdf: vi.fn(),
}));
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.clearAllMocks(); vi.unstubAllGlobals(); });

const open = () => {
  render(<RedaktionAgreementProposal />);
  fireEvent.change(screen.getByLabelText("Partner", { exact: true }), { target: { value: "TEST AB" } });
  return screen.getByRole("button", { name: /^Ladda ner avtalsförslag \(PDF\)$/ });
};

describe("avtalsförslagets nedladdning", () => {
  it("klickar en ansluten länk och städar först efter att nedladdningen startat", async () => {
    const revoke = vi.fn();
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: vi.fn(() => "blob:test"), revokeObjectURL: revoke }));
    vi.mocked(generateAgreementProposalPdf).mockResolvedValue(new Blob(["PDF"], { type: "application/pdf" }));
    let connected = false;
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function () {
      connected = this.isConnected;
      expect(this.download).toContain("d365se-avtalsforslag-test-ab-");
    });
    fireEvent.click(open());
    await waitFor(() => expect(click).toHaveBeenCalledOnce());
    expect(connected).toBe(true);
    expect(document.querySelector('a[href="blob:test"]')).toBeNull();
    expect(revoke).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("förklarar modulfel, behåller valen och tillåter ett nytt försök", async () => {
    const error = new TypeError("Failed to fetch dynamically imported module: /assets/old.js");
    vi.mocked(generateAgreementProposalPdf).mockRejectedValue(error);
    const button = open();
    fireEvent.click(button);
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(proposalDownloadError(error)));
    expect(screen.getByLabelText("Partner", { exact: true })).toHaveValue("TEST AB");
    expect(button).toBeEnabled();
  });

  it.each(["Importing a module script failed", "Loading chunk 5 failed", "Unable to preload CSS"])("identifierar %s", (message) => {
    expect(proposalDownloadError(new Error(message))).toContain("Notera dina val, ladda om sidan");
  });

  it("visar inte interna fel eller personuppgifter i felmeddelandet", () => {
    const message = proposalDownloadError(new Error("internal TEST AB contact@example.com"));
    expect(message).toContain("Dina val finns kvar");
    expect(message).not.toContain("contact@example.com");
  });
});