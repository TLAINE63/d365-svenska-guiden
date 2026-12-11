/** Keeps generated prose scannable even when the model returns one long paragraph. */
export function groupSentences(text: string, sentencesPerParagraph = 2): string {
  const output: string[] = [];

  for (const rawParagraph of text.split(/\n\s*\n|\n/)) {
    const paragraph = rawParagraph.trim();
    if (!paragraph) continue;
    const sentences = paragraph.match(/[^.!?]+[.!?]+|[^.!?]+$/g)?.map(s => s.trim()).filter(Boolean) || [paragraph];
    for (let i = 0; i < sentences.length; i += sentencesPerParagraph) {
      output.push(sentences.slice(i, i + sentencesPerParagraph).join(" "));
    }
  }

  return output.join("\n\n");
}
