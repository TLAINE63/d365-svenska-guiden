import { describe, expect, it } from "vitest";
import { buildTabData } from "../PartnerProductTabs";

const partner = (bc: Record<string, unknown>) => ({ slug: "x", name: "X", product_filters: { bc } }) as never;

describe("källmärkning av styrkor och 'därför väljer kunder'", () => {
  it("AI-sammanställd text visas aldrig som partnerns egna ord", () => {
    expect(buildTabData(partner({ whyChoose: "Text", ai_generated_why_keypoints: true }), "bc").whyAiGenerated).toBe(true);
  });
  it("partnerns egen text behåller partnern som källa", () => {
    expect(buildTabData(partner({ whyChoose: "Text" }), "bc").whyAiGenerated).toBe(false);
  });
});
