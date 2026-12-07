import { describe, expect, it } from "vitest";
import {
  cleanLinkedInSourceUrl,
  communitySourceName,
  followedLinkedInSource,
  isCommunityLinkedInPost,
  latestCommunityPosts,
} from "@/lib/aktuellt";

const POST = "https://www.linkedin.com/posts/microsoft-dynamics-365-community_dynamics365community-communitylounge-womenindynamics-activity-7534715660531212288-kkXd";

describe("community-inlägg från LinkedIn", () => {
  it("tar bort delningsspårningen från LinkedIn-länken", () => {
    expect(cleanLinkedInSourceUrl(`${POST}?utm_source=share&utm_medium=member_desktop&rcm=ACoAAA#x`)).toBe(POST);
  });

  it("lämnar andra adresser orörda", () => {
    const url = "https://www.microsoft.com/en-us/dynamics-365/blog/post/?p=1";
    expect(cleanLinkedInSourceUrl(url)).toBe(url);
  });

  it("känner igen inlägg från Microsoft Dynamics 365 Community på adressen", () => {
    const source = followedLinkedInSource(`${POST}?utm_source=share`);
    expect(source?.name).toBe("Microsoft Dynamics 365 Community");
    expect(communitySourceName(source!)).toBe("Microsoft Dynamics 365 Community på LinkedIn");
    expect(isCommunityLinkedInPost({ source_url: POST })).toBe(true);
  });

  it("räknar inte egna inlägg, andra konton eller förfalskade adresser som community", () => {
    for (const source_url of [
      "https://lnkd.in/p/ddyV-Zmm",
      "https://www.linkedin.com/posts/thomaslaine_crm-activity-1-abcd",
      "https://www.linkedin.com/posts/microsoft-dynamics-365-communityx_fake-activity-1",
      "https://linkedin.com.evil.example/posts/microsoft-dynamics-365-community_x",
      "https://www.microsoft.com/posts/microsoft-dynamics-365-community_x",
      null,
    ]) expect(isCommunityLinkedInPost({ source_url })).toBe(false);
  });

  it("visar högst tre notiser, nyast först", () => {
    const items = [
      { id: "a", source_url: POST, published_at: "2026-10-01" },
      { id: "b", source_url: "https://lnkd.in/p/x", published_at: "2026-12-06" },
      { id: "c", source_url: POST, published_at: "2026-12-05" },
      { id: "d", source_url: POST, published_at: "2026-11-01" },
      { id: "e", source_url: POST, published_at: "2026-11-20" },
    ];
    expect(latestCommunityPosts(items).map((i) => i.id)).toEqual(["c", "e", "d"]);
  });
});
