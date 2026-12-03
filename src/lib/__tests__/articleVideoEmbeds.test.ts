import { describe, it, expect } from "vitest";
import { splitArticleVideos } from "../articleVideoEmbeds";

describe("splitArticleVideos", () => {
  it("bäddar in ett stycke som bara är en YouTube-länk", () => {
    const parts = splitArticleVideos('<h2>Fråga</h2><p><a href="https://youtu.be/DitMX0anlh0?si=x">https://youtu.be/DitMX0anlh0</a></p><p>Text</p>');
    expect(parts.map((p) => p.type)).toEqual(["html", "video", "html"]);
    expect(parts[1]).toEqual({ type: "video", id: "DitMX0anlh0" });
  });

  it("lämnar YouTube-länkar i löpande text orörda", () => {
    const html = '<p>Se <a href="https://youtu.be/DitMX0anlh0">samtalet</a> här.</p>';
    expect(splitArticleVideos(html)).toEqual([{ type: "html", html }]);
  });

  it("bäddar in ett stycke med kort etikett i fetstil före länken och behåller länktexten som titel", () => {
    const parts = splitArticleVideos('<p><strong>Se hela samtalet på YouTube:</strong> <a href="https://www.youtube.com/watch?v=xcYwWLuZvac" target="_blank">Vivicta om Dynamics 365 (33 min)</a></p><p>Text</p>');
    expect(parts[0]).toEqual({ type: "video", id: "xcYwWLuZvac", label: "Vivicta om Dynamics 365 (33 min)" });
    expect(parts[1].type).toBe("html");
  });

  it("gör inte en spelare av en länk till kanalen eller av ett stycke med flera länkar", () => {
    const channel = '<p><a href="https://www.youtube.com/@thomaslaine-d365">Kanalen</a></p>';
    const two = '<p><a href="https://youtu.be/DitMX0anlh0">avsnittet</a>. Fler på <a href="https://www.youtube.com/@thomaslaine-d365">kanalen</a></p>';
    expect(splitArticleVideos(channel)).toEqual([{ type: "html", html: channel }]);
    expect(splitArticleVideos(two)).toEqual([{ type: "html", html: two }]);
  });
});
