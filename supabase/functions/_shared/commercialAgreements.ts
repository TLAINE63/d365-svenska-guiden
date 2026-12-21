export const INCLUDED_PRESENCE_PRODUCTS = 3;

export function defaultAnnualEnd(start: string): string {
  if (!validDate(start)) return "";
  const [year, month, day] = start.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year + 1, month, 0)).getUTCDate();
  const anniversary = new Date(Date.UTC(year + 1, month - 1, Math.min(day, lastDay)));
  anniversary.setUTCDate(anniversary.getUTCDate() - 1);
  return anniversary.toISOString().slice(0, 10);
}

export function validDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
}

export function periodError(start: string | null, end: string | null): string | null {
  if (start && !validDate(start) || end && !validDate(end)) return "Ange giltiga datum som ÅÅÅÅ-MM-DD.";
  if (end && (!start || end < start)) return "Slutdatum måste vara samma dag eller senare än startdatum.";
  return null;
}

export function presenceProductCount(extra: number): number {
  if (!Number.isInteger(extra) || extra < 0) throw new Error("Antalet extra produkter måste vara ett heltal från noll.");
  return INCLUDED_PRESENCE_PRODUCTS + extra;
}