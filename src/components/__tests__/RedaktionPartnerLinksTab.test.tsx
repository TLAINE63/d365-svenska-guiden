import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import RedaktionPartnerLinksTab from "../RedaktionPartnerLinksTab";

const mocks = vi.hoisted(() => ({ invoke: vi.fn(), success: vi.fn(), error: vi.fn() }));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { functions: { invoke: mocks.invoke } },
}));
vi.mock("sonner", () => ({
  toast: { success: mocks.success, error: mocks.error, message: vi.fn() },
}));

const basicPartner = {
  id: "partner-1",
  name: "Testpartner",
  slug: "testpartner",
  is_featured: false,
  hide_basic_card: false,
};

function AdminListHarness() {
  const [partner, setPartner] = useState(basicPartner);
  const [queryClient] = useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <RedaktionPartnerLinksTab
        token="admin-token"
        partners={[partner]}
        onSessionExpired={vi.fn()}
        onUpdated={() => setPartner({ ...partner, is_featured: true })}
      />
    </QueryClientProvider>
  );
}

describe("RedaktionPartnerLinksTab", () => {
  beforeAll(() => {
    HTMLElement.prototype.hasPointerCapture = vi.fn();
    HTMLElement.prototype.setPointerCapture = vi.fn();
    HTMLElement.prototype.releasePointerCapture = vi.fn();
    HTMLElement.prototype.scrollIntoView = vi.fn();
  });
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.invoke.mockResolvedValue({ data: {}, error: null });
  });
  afterEach(cleanup);

  it("visar den nya nivån när Admin har hämtat om partnern efter sparning", async () => {
    render(<AdminListHarness />);

    const trigger = screen.getByRole("combobox", { name: "Nivå för Testpartner" });
    expect(trigger).toHaveTextContent("Grundprofil");
    fireEvent.pointerDown(trigger);
    fireEvent.click(trigger);
    fireEvent.click(await screen.findByRole("option", { name: "Premium" }));

    await waitFor(() => expect(mocks.invoke).toHaveBeenCalledWith("manage-partners", {
      body: {
        action: "update",
        id: "partner-1",
        partner: { is_featured: true, hide_basic_card: false },
        token: "admin-token",
      },
    }));
    await waitFor(() => expect(trigger).toHaveTextContent("Premium"));
  });
});
