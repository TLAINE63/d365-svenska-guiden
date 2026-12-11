/** Remove internal additions (homepage attribution, the reload marker after a new version) without touching functional query parameters. */
export function cleanAddressSearch(search: string): string {
  const params = new URLSearchParams(search);
  const home = params.getAll("source").includes("startsida");
  if (!home && !params.has("_r")) return search;
  params.delete("_r");
  if (home) {
    const sources = params.getAll("source").filter((value) => value !== "startsida");
    params.delete("source");
    sources.forEach((value) => params.append("source", value));
  }
  const remaining = params.toString();
  return remaining ? `?${remaining}` : "";
}
