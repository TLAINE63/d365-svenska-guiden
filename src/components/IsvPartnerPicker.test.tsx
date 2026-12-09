import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import IsvPartnerPicker from "./IsvPartnerPicker";

vi.mock("@/hooks/useAllPartnerNames", () => ({
  useAllPartnerNames: () => ({
    isLoading: false,
    data: [
      { id: "1", name: "BC-partnern", slug: "bc", is_featured: true, agreement_signed: true, product_filters: { bc: {} } },
      { id: "2", name: "FSCM-partnern", slug: "fsc", is_featured: false, agreement_signed: false, product_filters: { fsc: {} } },
      { id: "3", name: "Säljpartnern", slug: "sales", is_featured: false, agreement_signed: false, product_filters: { sales: {} } },
    ],
  }),
}));

describe("IsvPartnerPicker", () => {
  it("visar bara partners för den produkt som profileras", () => {
    render(<IsvPartnerPicker value={[]} onChange={() => {}} products={["Business Central"]} />);
    expect(screen.getByText("BC-partnern")).toBeInTheDocument();
    expect(screen.queryByText("FSCM-partnern")).not.toBeInTheDocument();
    expect(screen.queryByText("Säljpartnern")).not.toBeInTheDocument();
  });

  it("följer produkten när den ändras och kan visa alla partners", () => {
    const { rerender } = render(<IsvPartnerPicker value={[]} onChange={() => {}} products={["Business Central"]} />);
    rerender(<IsvPartnerPicker value={[]} onChange={() => {}} products={["Finance & Supply Chain Management"]} />);
    expect(screen.getByText("FSCM-partnern")).toBeInTheDocument();
    expect(screen.queryByText("BC-partnern")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Visa alla partners" }));
    expect(screen.getByText("BC-partnern")).toBeInTheDocument();
    expect(screen.getByText("Säljpartnern")).toBeInTheDocument();
  });

  it("visar alla partners när produkten saknar produktområde", () => {
    render(<IsvPartnerPicker value={[]} onChange={() => {}} products={[]} />);
    expect(screen.getByText("BC-partnern")).toBeInTheDocument();
    expect(screen.getByText("FSCM-partnern")).toBeInTheDocument();
  });
});
