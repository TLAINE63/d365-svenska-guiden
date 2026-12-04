/** Remove internal homepage attribution without touching functional query parameters. */
export function cleanAddressSearch(search: string): string {
  const params = new URLSearchParams(search);
  if (!params.getAll("source").includes("startsida")) return search;
  const sources = params.getAll("source").filter((value) => value !== "startsida");
  params.delete("source");
  sources.forEach((value) => params.append("source", value));
  const remaining = params.toString();
  return remaining ? `?${remaining}` : "";
}