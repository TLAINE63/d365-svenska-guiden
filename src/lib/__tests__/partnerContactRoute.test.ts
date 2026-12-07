import { describe, expect, it } from "vitest";
import { hasContactRoute, splitRecipients } from "@/lib/partnerContactRoute";

describe("Partner utan bekräftad kontaktväg", () => {
  it("United Hours erbjuds inte direktkontakt, övriga gör det", () => {
    expect(hasContactRoute("united-hours")).toBe(false);
    expect(hasContactRoute("bisqo")).toBe(true);
  });
  it("en partner utan kontaktväg tas bort ur en förfrågan till flera", () => {
    const { reachable, unreachable } = splitRecipients([{ slug: "bisqo" }, { slug: "united-hours" }, { slug: "4ps-sweden" }]);
    expect(reachable.map((r) => r.slug)).toEqual(["bisqo", "4ps-sweden"]);
    expect(unreachable.map((r) => r.slug)).toEqual(["united-hours"]);
  });
});
