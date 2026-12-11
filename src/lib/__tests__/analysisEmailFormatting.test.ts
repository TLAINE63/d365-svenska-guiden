import { describe, expect, it } from "vitest";
import { formatAiMarkdown, sanitizeHtml } from "../../../supabase/functions/send-analysis-email/analysisFormatting";

describe("resultatmejlets textformatering", () => {
  it("gör underrubriker och stycken läsbara utan synlig markdown", () => {
    const html = formatAiMarkdown("## Ert nuläge\nNi arbetar i **flera bolag**.\n\n## Nästa steg\nBeskriv kraven.");
    expect(html).toContain("<h3");
    expect(html).toContain("Ert nuläge");
    expect(html).toContain("Ni arbetar i flera bolag.");
    expect(html).not.toContain("**");
    expect(html.match(/<p /g)).toHaveLength(2);
  });

  it("behåller escapning av osäker HTML när texten formateras", () => {
    const html = formatAiMarkdown("## <img src=x onerror=alert(1)>\n<script>alert(1)</script>");
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;img");
    expect(sanitizeHtml("<&>")).toBe("&lt;&amp;&gt;");
  });
});
