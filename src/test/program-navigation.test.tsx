import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ProgramNavigation from "@/components/ProgramNavigation";

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe("programmenyns aktiva huvudknapp", () => {
  it.each(["partners", "isv"] as const)("rullar %s högst upp och tar bort avsnittsankaret", (audience) => {
    window.history.replaceState({}, "", "/#priser-innehall");
    const scroll = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    render(<MemoryRouter><ProgramNavigation audience={audience} sections={[]} /></MemoryRouter>);
    fireEvent.click(screen.getByRole("link", { name: audience === "partners" ? /Dynamics.*365-partners/ : "ISV-leverantörer" }));
    expect(scroll).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
    expect(window.location.hash).toBe("");
  });

  it("behåller vanlig navigering till det andra programmet", () => {
    const scroll = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    render(<MemoryRouter><ProgramNavigation audience="partners" sections={[]} /></MemoryRouter>);
    fireEvent.click(screen.getByRole("link", { name: "ISV-leverantörer" }));
    expect(scroll).not.toHaveBeenCalled();
  });
});