// Shared premium cover for the needs-analysis PDFs (ERP, CRM, customer service).
// Drawn with vector shapes only, so it needs no image and looks the same in download and email.
import type { jsPDF } from "jspdf";
import type { RGB } from "./pdfBrand";
import { PDF_BRAND } from "./pdfBrand";

export interface AnalysisCoverOptions {
  eyebrow: string;
  title: string;
  subtitle?: string;
  company?: string;
  contact?: string;
  email?: string;
  /** YYYY-MM-DD */
  date: string;
  tagline: string;
}

const NAVY_TOP: RGB = [15, 23, 41];
const NAVY_BOTTOM: RGB = [21, 50, 68];
const RING: RGB = [44, 66, 94];
const PANEL: RGB = [24, 40, 62];
const PANEL_LINE: RGB = [56, 78, 106];
const SOFT: RGB = [176, 190, 207];
const TEAL_LIGHT: RGB = [94, 205, 184];
const ORANGE: RGB = [226, 96, 52];

const mix = (a: RGB, b: RGB, t: number): RGB => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t)) as RGB;

function fitText(doc: jsPDF, text: string, width: number, size: number, min = 7): void {
  doc.setFontSize(size);
  while (doc.getTextWidth(text) > width && size > min) { size -= 0.5; doc.setFontSize(size); }
}

/** Draws the cover on the current page. The caller adds the next page. */
export function drawAnalysisCover(doc: jsPDF, o: AnalysisCoverOptions): void {
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();
  const m = 22;

  // Background: navy gradient in thin bands.
  const bands = 90;
  for (let i = 0; i < bands; i++) {
    doc.setFillColor(...mix(NAVY_TOP, NAVY_BOTTOM, i / (bands - 1)));
    doc.rect(0, (h / bands) * i, w, h / bands + 0.4, "F");
  }

  // Orbit rings with three nodes, top right.
  const cx = w + 6, cy = 58;
  doc.setLineWidth(0.25);
  [38, 56, 74, 92, 110, 128, 146, 164].forEach((r, i) => {
    doc.setDrawColor(...mix(RING, NAVY_TOP, i / 10));
    doc.circle(cx, cy, r, "S");
  });
  const node = (r: number, deg: number, size: number, color: RGB) => {
    const a = (deg * Math.PI) / 180;
    doc.setFillColor(...color);
    doc.circle(cx + Math.cos(a) * r, cy + Math.sin(a) * r, size, "F");
  };
  node(56, 152, 2.2, ORANGE);
  node(92, 128, 1.6, TEAL_LIGHT);
  node(128, 163, 1.3, [255, 255, 255]);
  node(110, 110, 1, SOFT);

  // Wordmark.
  doc.setFillColor(...ORANGE);
  doc.rect(m, 21.5, 1.3, 9.5, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(21);
  doc.setTextColor(255, 255, 255);
  doc.text("d365", m + 4, 29.5);
  const markW = doc.getTextWidth("d365");
  doc.setTextColor(...ORANGE);
  doc.text(".", m + 4 + markW, 29.5);
  const dotW = doc.getTextWidth(".");
  doc.setFont("helvetica", "normal");
  doc.setTextColor(255, 255, 255);
  doc.text("se", m + 4 + markW + dotW, 29.5);

  // Title block.
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...TEAL_LIGHT);
  doc.text(o.eyebrow.toUpperCase(), m, 142, { charSpace: 1.4 });

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(30);
  const titleLines = doc.splitTextToSize(o.title, w - m * 2 - 20) as string[];
  let y = 157;
  titleLines.slice(0, 3).forEach((line) => { doc.text(line, m, y); y += 12.5; });

  doc.setFillColor(...ORANGE);
  doc.rect(m, y - 5, 26, 1.2, "F");
  y += 6;

  if (o.subtitle) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(12);
    doc.setTextColor(...SOFT);
    (doc.splitTextToSize(o.subtitle, w - m * 2 - 30) as string[]).slice(0, 3).forEach((line) => { doc.text(line, m, y); y += 6; });
  }

  // Recipient panel.
  const py = 228, ph = 36, pw = w - m * 2;
  doc.setFillColor(...PANEL);
  doc.setDrawColor(...PANEL_LINE);
  doc.setLineWidth(0.3);
  doc.roundedRect(m, py, pw, ph, 2.5, 2.5, "FD");
  const cols = [
    { label: "Framtagen för", lines: [o.company || ""] , bold: true },
    { label: "Kontakt", lines: [o.contact || "", o.email || ""], bold: false },
    { label: "Datum", lines: [o.date], bold: false },
  ];
  const widths = [pw * 0.35, pw * 0.45, pw * 0.2];
  let x = m;
  cols.forEach((c, i) => {
    const inner = widths[i] - 12;
    if (i > 0) { doc.setDrawColor(...PANEL_LINE); doc.line(x, py + 7, x, py + ph - 7); }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(...TEAL_LIGHT);
    doc.text(c.label.toUpperCase(), x + 6, py + 11, { charSpace: 0.8 });
    let ly = py + 19;
    c.lines.filter(Boolean).forEach((line, li) => {
      doc.setFont("helvetica", li === 0 && i < 2 ? "bold" : "normal");
      doc.setTextColor(...(li === 0 ? ([255, 255, 255] as RGB) : SOFT));
      const size = li === 0 ? 11.5 : 9.5;
      doc.setFontSize(size);
      // Long names wrap to two lines at a slightly smaller size instead of crossing the divider.
      const wraps = c.lines.filter(Boolean).length === 1 && doc.getTextWidth(line) > inner;
      if (wraps) {
        doc.setFontSize(9.5);
        (doc.splitTextToSize(line, inner) as string[]).slice(0, 3).forEach((part) => { doc.text(part, x + 6, ly); ly += 4.6; });
      } else {
        fitText(doc, line, inner, size, 5.5);
        doc.text(line, x + 6, ly);
        ly += 6.5;
      }
    });
    x += widths[i];
  });

  // Footer.
  doc.setDrawColor(...PANEL_LINE);
  doc.setLineWidth(0.2);
  doc.line(m, h - 22, w - m, h - 22);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...SOFT);
  doc.text(o.tagline, m, h - 15);

  doc.setTextColor(...PDF_BRAND.text);
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.2);
}
