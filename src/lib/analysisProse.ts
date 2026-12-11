export type AnalysisProseBlock = {
  kind: "heading" | "paragraph" | "bullet";
  text: string;
};

function cleanInlineMarkdown(text: string): string {
  return text
    .replace(/\*\*([^*\n]+?)\*\*/g, "$1")
    .replace(/(^|[^*])\*([^*\n]+?)\*(?!\*)/g, "$1$2")
    .replace(/`([^`\n]+?)`/g, "$1")
    .trim();
}

/**
 * Turns the AI analysis' small, whitelisted markdown subset into PDF blocks.
 * Ordinary line breaks belong to the same paragraph; blank lines separate topics.
 */
export function parseAnalysisProse(input: string): AnalysisProseBlock[] {
  const blocks: AnalysisProseBlock[] = [];
  let paragraph: string[] = [];

  const flushParagraph = () => {
    const text = cleanInlineMarkdown(paragraph.join(" "));
    if (text) blocks.push({ kind: "paragraph", text });
    paragraph = [];
  };

  for (const rawLine of input.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) {
      flushParagraph();
      continue;
    }

    const heading = line.match(/^#{1,4}\s+(.+)$/);
    if (heading) {
      flushParagraph();
      const text = cleanInlineMarkdown(heading[1]);
      if (text) blocks.push({ kind: "heading", text });
      continue;
    }

    const bullet = line.match(/^[-*•]\s+(.+)$/);
    if (bullet) {
      flushParagraph();
      const text = cleanInlineMarkdown(bullet[1]);
      if (text) blocks.push({ kind: "bullet", text });
      continue;
    }

    paragraph.push(line);
  }

  flushParagraph();
  return blocks;
}
