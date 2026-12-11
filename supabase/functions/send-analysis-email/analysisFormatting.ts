// HTML sanitization to prevent XSS in emails
export function sanitizeHtml(input: string): string {
  if (typeof input !== "string") return "";
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/**
 * Formats the analysis' small markdown subset for email. All source text is
 * escaped before fixed, safe wrappers are added.
 */
export function formatAiMarkdown(input: string, maxLen = 6000): string {
  if (typeof input !== "string" || !input.trim()) return "";
  const clipped = input.slice(0, maxLen);
  const escaped = sanitizeHtml(clipped);

  const lines = escaped.split(/\r?\n/);
  const out: string[] = [];
  let listType: "ul" | "ol" | null = null;
  const closeList = () => {
    if (listType) { out.push(`</${listType}>`); listType = null; }
  };
  const paraBuf: string[] = [];
  const flushPara = () => {
    if (paraBuf.length) {
      out.push(`<p style="margin:0 0 18px 0;line-height:1.75;font-size:15px;color:#1a1a1a;">${paraBuf.join(" ")}</p>`);
      paraBuf.length = 0;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) { flushPara(); closeList(); continue; }

    const h = line.match(/^(#{1,4})\s+(.+)$/);
    if (h) {
      flushPara(); closeList();
      const level = Math.min(4, Math.max(2, h[1].length + 1));
      const size = level === 2 ? "18px" : level === 3 ? "16px" : "15px";
      const topMargin = level === 2 ? "28px" : "22px";
      out.push(`<h${level} style="color:#0E7C86;margin:${topMargin} 0 10px 0;font-size:${size};font-weight:700;line-height:1.35;letter-spacing:-0.01em;">${h[2]}</h${level}>`);
      continue;
    }

    const ol = line.match(/^(\d+)[.)]\s+(.+)$/);
    if (ol) {
      flushPara();
      if (listType !== "ol") { closeList(); out.push('<ol style="margin:0 0 18px 22px;padding:0;line-height:1.7;font-size:15px;color:#1a1a1a;">'); listType = "ol"; }
      out.push(`<li style="margin:0 0 8px 0;padding-left:4px;">${ol[2]}</li>`);
      continue;
    }

    const ul = line.match(/^[-*•]\s+(.+)$/);
    if (ul) {
      flushPara();
      if (listType !== "ul") { closeList(); out.push('<ul style="margin:0 0 18px 22px;padding:0;line-height:1.7;font-size:15px;color:#1a1a1a;">'); listType = "ul"; }
      out.push(`<li style="margin:0 0 8px 0;padding-left:4px;">${ul[1]}</li>`);
      continue;
    }

    closeList();
    paraBuf.push(line);
  }
  flushPara(); closeList();

  return stripInlineMarkdown(out.join("\n"));
}

/** Inline markers are removed; the already-escaped text remains plain text. */
export function stripInlineMarkdown(escaped: string): string {
  return escaped
    .replace(/\*\*([^*\n]+?)\*\*/g, "$1")
    .replace(/(^|[^\*])\*([^*\n]+?)\*(?!\*)/g, "$1$2")
    .replace(/`([^`\n]+?)`/g, "$1");
}

export function formatAiInline(input: string, maxLen = 500): string {
  if (typeof input !== "string") return "";
  return stripInlineMarkdown(sanitizeHtml(input.slice(0, maxLen)));
}
