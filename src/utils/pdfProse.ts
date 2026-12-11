import type { jsPDF } from "jspdf";
import { parseAnalysisProse } from "@/lib/analysisProse";

interface PdfProseOptions {
  doc: jsPDF;
  text: string;
  margin: number;
  contentWidth: number;
  startY: number;
  fontSize?: number;
  lineGap?: number;
  /** Returns the same Y, or the top margin after adding a page. */
  ensureSpace: (needed: number, currentY: number) => number;
}

/** Writes scannable AI prose with real subheadings and no visible markdown. */
export function writePdfProse({
  doc, text, margin, contentWidth, startY, fontSize = 9.5, lineGap = 5.8, ensureSpace,
}: PdfProseOptions): number {
  const blocks = parseAnalysisProse(text);
  let y = startY;

  blocks.forEach((block, index) => {
    const isHeading = block.kind === "heading";
    const isBullet = block.kind === "bullet";
    const indent = isBullet ? 5 : 0;
    const value = isBullet ? `- ${block.text}` : block.text;

    doc.setFontSize(isHeading ? fontSize + 0.5 : fontSize);
    doc.setFont("helvetica", isHeading ? "bold" : "normal");
    doc.setTextColor(...(isHeading ? [14, 124, 134] : [40, 40, 40]) as [number, number, number]);

    const lines = doc.splitTextToSize(value, contentWidth - indent) as string[];
    // A subheading always gets room for at least one following text line.
    y = ensureSpace(lines.length * lineGap + (isHeading ? lineGap * 2 : 1), y);
    lines.forEach((line: string) => {
      y = ensureSpace(lineGap + 1, y);
      doc.text(line, margin + indent, y);
      y += lineGap;
    });

    if (index < blocks.length - 1 && !isHeading) y += isBullet ? 1.5 : 3;
  });

  return y + 4;
}
