import { describe, expect, it } from "vitest";
import { filterGroups, presenceSteps, vendorGroups } from "@/lib/isvWorkspace";

const vendors = [
  { slug: "aimplan", name: "Aimplan", publication_status: "published", premium_vendor: false },
  { slug: "continia", name: "Continia", publication_status: "published", premium_vendor: true, information_status: "verified", last_verified_date: "2026-12-01", logo_url: "https://x/logo.png" },
];
const products = [
  { solution_id: "aimplan", name: "Aimplan", vendor: "Aimplan", vendor_slug: null },
  { solution_id: "doc-capture", name: "Document Capture", vendor: "Continia", vendor_slug: "continia", premium_product: true, information_status: "verified", last_verified_date: "2026-12-01" },
  { solution_id: "banking", name: "Banking", vendor: "Continia", vendor_slug: "continia" },
  { solution_id: "solo", name: "Solo", vendor: "Utan profil AB", vendor_slug: null },
];

describe("ISV-vyn per leverantör", () => {
  const groups = vendorGroups(vendors, products);

  it("samlar varje produkt under sin leverantör, via koppling eller exakt namn", () => {
    expect(groups.find((g) => g.key === "aimplan")?.products.map((p) => p.solution_id)).toEqual(["aimplan"]);
    expect(groups.find((g) => g.key === "continia")?.products.map((p) => p.name)).toEqual(["Banking", "Document Capture"]);
  });

  it("visar produkter utan leverantörsprofil som en egen grupp, aldrig under en annan leverantör", () => {
    const solo = groups.find((g) => g.name === "Utan profil AB");
    expect(solo?.vendor).toBeNull();
    expect(solo?.slug).toBeUndefined();
    expect(groups.reduce((n, g) => n + g.products.length, 0)).toBe(products.length);
  });

  it("hittar leverantören när man söker på ett produktnamn", () => {
    expect(filterGroups(groups, "document capture", "all").map((g) => g.name)).toEqual(["Continia"]);
  });

  it("filtrerar på leverantörens nivå", () => {
    expect(filterGroups(groups, "", "premium").map((g) => g.name)).toEqual(["Continia"]);
    expect(filterGroups(groups, "", "verified").map((g) => g.name)).toEqual(["Continia"]);
  });

  it("räknar aldrig Premium som verifiering", () => {
    const g = vendorGroups([{ ...vendors[0], premium_vendor: true }], [{ ...products[0], premium_product: true }])[0];
    const steps = Object.fromEntries(presenceSteps(g).map((s) => [s.id, s.done]));
    expect(steps).toEqual({ vendor: true, products: true, vendor_verified: false, products_verified: false, logo: false });
  });
});
