import { describe, it, expect } from "vitest";
import { renderHook } from "@testing-library/react";
import { useNeutralOrder } from "@/hooks/useNeutralOrder";
import { seededShuffle, getSessionSeed } from "@/hooks/usePartnerFilters";

describe("useNeutralOrder", () => {
  const names = ["B3 Elevate", "Cepheo", "Columbus", "CRMK", "Fellowmind", "NAB Solutions", "Nexer", "Sirocco Group", "Vivicta"];

  it("visar samma partners i besökets slumpade ordning, inte i bokstavsordning", () => {
    const { result } = renderHook(() => useNeutralOrder(names));
    expect(result.current).toEqual(seededShuffle(names, getSessionSeed()));
    expect([...result.current].sort()).toEqual([...names].sort());
  });

  it("ger varje partner förstaplatsen ungefär lika ofta över många besök", () => {
    const first: Record<string, number> = {};
    for (let seed = 0; seed < 9000; seed++) {
      const top = seededShuffle(names, seed)[0];
      first[top] = (first[top] || 0) + 1;
    }
    for (const n of names) expect(first[n]).toBeGreaterThan(800);
  });
});
