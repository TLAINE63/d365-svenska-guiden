import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { PartnerCompareProvider, usePartnerCompare } from "@/contexts/PartnerCompareContext";
import { ShortlistProvider, useShortlist } from "@/contexts/ShortlistContext";
import { useSavePartner } from "@/hooks/useSavePartner";
import { reloadPlan2027 } from "@/lib/plan2027/store";

const Probe = ({ slug }: { slug: string }) => {
  const { saved, planOnly, toggle } = useSavePartner(slug, slug.toUpperCase());
  return (
    <button onClick={() => toggle(`/partner/${slug}/`, true)}>
      {slug}:{saved ? (planOnly ? "plan" : "kortlista") : "ej"}
    </button>
  );
};
const State = () => {
  const kortlista = useShortlist();
  const compare = usePartnerCompare();
  return (
    <>
      <p data-testid="kortlista">{kortlista.items.map((i) => i.slug).join(",")}</p>
      <p data-testid="val">{compare.selected.map((i) => i.slug).join(",")}</p>
      <button onClick={() => compare.remove("a")}>kryss-a</button>
    </>
  );
};
const setup = () =>
  render(
    <PartnerCompareProvider>
      <ShortlistProvider>
        {["a", "b", "c", "d"].map((s) => <Probe key={s} slug={s} />)}
        <State />
      </ShortlistProvider>
    </PartnerCompareProvider>,
  );

describe("kortens spara-knapp", () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); reloadPlan2027(); });

  it("sparar partnern både i det flytande valet och i kortlistan", () => {
    setup();
    fireEvent.click(screen.getByText("a:ej"));
    expect(screen.getByTestId("kortlista").textContent).toBe("a");
    expect(screen.getByTestId("val").textContent).toBe("a");
    expect(screen.getByText("a:kortlista")).toBeTruthy();
  });

  it("lägger en fjärde partner i Min plan, kortlistan rymmer tre", () => {
    setup();
    for (const s of ["a", "b", "c", "d"]) fireEvent.click(screen.getByText(`${s}:ej`));
    expect(screen.getByTestId("kortlista").textContent).toBe("a,b,c");
    expect(screen.getByText("d:plan")).toBeTruthy();
  });

  it("tar bort partnern från båda vid nytt klick, krysset i fältet behåller kortlistan", () => {
    setup();
    fireEvent.click(screen.getByText("a:ej"));
    fireEvent.click(screen.getByText("b:ej"));
    fireEvent.click(screen.getByText("kryss-a"));
    expect(screen.getByTestId("kortlista").textContent).toBe("a,b");
    expect(screen.getByText("a:kortlista")).toBeTruthy();
    fireEvent.click(screen.getByText("b:kortlista"));
    expect(screen.getByTestId("kortlista").textContent).toBe("a");
    expect(screen.getByTestId("val").textContent).toBe("");
  });
});
