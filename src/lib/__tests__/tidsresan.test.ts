import { TIDSRESAN_CARDS, TIDSRESAN_FINAL_SLUG } from "@/data/tidsresanOverview";
import { describe, expect, it } from "vitest";
import { cardSentence, isSeriesPublic, leftColumnCount, otherParts, partBySlug, partsInReadingOrder, publishedParts, type TidsresanPart } from "@/lib/tidsresan";
import { isPreviewHost } from "@/lib/previewHost";

const part = (number: number, status: TidsresanPart["status"]): TidsresanPart => ({
  number, slug: `del-${number}`, publishedAt: "2027-01-14", updatedAt: null, status,
  title: "t", description: "Första meningen. Andra meningen.", heading: "h", lead: "l",
});

describe("Tidsresan: utkast är aldrig publika", () => {
  it("visar bara publicerade delar, nyast först", () => {
    const parts = [part(1, "published"), part(2, "draft"), part(3, "published")];
    expect(publishedParts(parts).map((p) => p.number)).toEqual([3, 1]);
  });

  it("visar samlingssidans publicerade delar i läsordning 1 till 9", () => {
    const parts = [9, 3, 7, 1, 6, 4, 8, 2, 5].map((n) => part(n, "published"));
    parts.push(part(10, "draft"));
    expect(partsInReadingOrder(publishedParts(parts)).map((p) => p.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(parts[0].number).toBe(9);
  });

  it("håller samlingssidan stängd tills en del är publicerad", () => {
    expect(isSeriesPublic([part(1, "draft")])).toBe(false);
    expect(isSeriesPublic([part(1, "draft"), part(2, "published")])).toBe(true);
  });

  it("lämnar inte ut ett utkast på dess adress utom i förhandsvisning", () => {
    const parts = [part(1, "draft")];
    expect(partBySlug("del-1", false, parts)).toBeNull();
    expect(partBySlug("del-1", true, parts)?.number).toBe(1);
    expect(partBySlug("saknas", true, parts)).toBeNull();
  });

  it("räknar d365.se som publik och förhandsvisningen som förhandsvisning", () => {
    expect(isPreviewHost("d365.se")).toBe(false);
    expect(isPreviewHost("www.d365.se")).toBe(false);
    expect(isPreviewHost("d365-svenska-guiden.lovable.app")).toBe(false);
    expect(isPreviewHost("id-preview--d9e90f0f-f133-4101-acbb-fd63a5b8b573.lovable.app")).toBe(true);
  });

  it("länkar bara till andra publicerade delar under Fler delar i serien", () => {
    const parts = [part(1, "published"), part(2, "published"), part(3, "draft")];
    expect(otherParts("del-1", parts).map((p) => p.number)).toEqual([2]);
    expect(otherParts("del-2", parts).map((p) => p.number)).toEqual([1]);
    expect(otherParts("del-1", [part(1, "published"), part(2, "draft")])).toEqual([]);
  });

  it("delar frågorna jämnt på två spalter med den extra frågan till vänster", () => {
    expect(leftColumnCount(6)).toBe(3);
    expect(leftColumnCount(7)).toBe(4);
  });

  it("tar första meningen till kortet", () => {
    expect(cardSentence("Första meningen. Andra meningen.")).toBe("Första meningen.");
  });
  it("har redaktionell rubrik och verksamhetsområde för varje publicerad del i den nya översikten", () => {
    const published = publishedParts();
    expect(published.length).toBe(10);
    for (const p of published) {
      expect(TIDSRESAN_CARDS[p.slug]?.title, p.slug).toBeTruthy();
      expect(TIDSRESAN_CARDS[p.slug]?.area, p.slug).toBeTruthy();
    }
    expect(TIDSRESAN_CARDS["ringer-nagon-era-leads"].title).toBe("Rekordmånga leads.");
    expect(TIDSRESAN_CARDS["stammer-ert-lagersaldo"].title).toBe("Enligt systemet finns den här.");
    expect(published.some((p) => p.slug === TIDSRESAN_FINAL_SLUG)).toBe(true);
  });
});
