/** Reject oversized notes before any event update or outbound email. */
export function reviewNotes(value: unknown): { valid: true; notes: string | null } | { valid: false } {
  if (value === undefined || value === null) return { valid: true, notes: null };
  if (typeof value !== "string" || value.length > 1000) return { valid: false };
  const notes = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
  return { valid: true, notes: notes || null };
}