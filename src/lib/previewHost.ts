/** Känner igen Lovables förhandsvisningar och lokal utveckling. Väljer bara beteende, ger aldrig behörighet. */
const SUFFIXES = [".lovable.app", ".gpt-eng.com", ".gptengineer.run"];
const LIVE_ZONES = [".lovableproject.com", ".lovableproject-dev.com"];

export function isPreviewHost(hostname: string): boolean {
  const host = (hostname || "").toLowerCase();
  if (host === "localhost" || host === "127.0.0.1") return true;
  if (LIVE_ZONES.some((z) => host.endsWith(z))) return true;
  const suffix = SUFFIXES.find((s) => host.endsWith(s));
  if (!suffix) return false;
  const labels = host.slice(0, -suffix.length).split(".");
  const first = labels[0];
  if (/^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(first)) return true;
  if (/^project--[0-9a-f-]{36}-dev$/.test(first)) return true;
  return labels.length === 2 && /^live--[0-9a-f-]{36}(?:-thr[_-][a-z0-9]+)?$/.test(first);
}

export function onPreviewHost(): boolean {
  return typeof window !== "undefined" && isPreviewHost(window.location.hostname);
}
