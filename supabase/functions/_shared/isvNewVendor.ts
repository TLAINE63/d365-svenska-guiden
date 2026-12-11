// Regler för en ny ISV-leverantör som läggs upp utan produkter (import-fri, testas i src/test).
/** Kortnamn i adresser: gemener, a–z och siffror, bindestreck mellan orden. */
export function vendorSlugFromName(name: string): string {
  return name.toLowerCase().replace(/[åä]/g, "a").replace(/ö/g, "o").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "");
}
/** Tom webbplats ger null, ogiltig ger false. */
export function normalizeWebsite(v: string | null | undefined): string | null | false {
  const t = (v || "").trim();
  if (!t) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`);
    return u.hostname.includes(".") ? u.toString() : false;
  } catch { return false; }
}
