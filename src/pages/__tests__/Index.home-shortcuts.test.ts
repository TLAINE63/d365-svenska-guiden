/**
 * Startsida 2027: situationsvalen mäts som förut och partnerantalen dubbelräknas inte.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import partnerData from "@/data/partnerData.json";
import basicPartnerRoutes from "@/data/basicPartnerRoutes.json";

const src = fs.readFileSync(path.resolve(process.cwd(), "src/pages/Index.tsx"), "utf-8");

describe("Startsidan – mätning och partnerantal", () => {
  it("rapporterar besökarens valda situation med samma händelser som tidigare", () => {
    for (const name of ["hero_intent_clicked", "home_path_click", "homepage_journey_selected"]) expect(src).toContain(name);
  });

  it("anger inga frågor och svar i strukturerad data när de inte syns på sidan", () => {
    expect(src).not.toContain("FAQSchema");
  });

  it("dubbelräknar inga partners mellan profilerade och grundprofiler", () => {
    const featured = new Set((partnerData as any[]).filter((p) => p.is_featured).map((p) => p.slug));
    const basic = (basicPartnerRoutes as any[]).map((b) => b.slug);
    expect(new Set(basic).size).toBe(basic.length);
    expect(basic.filter((s) => featured.has(s))).toEqual([]);
  });
});
