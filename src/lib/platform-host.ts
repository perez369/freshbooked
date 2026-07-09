/** Hostnames that serve the FreshBooked platform (accounts / domains admin). */
export function getPlatformHosts(): string[] {
  const raw =
    process.env.PLATFORM_HOSTS ??
    process.env.PLATFORM_HOST ??
    "localhost:3000,127.0.0.1:3000";
  return raw.split(",").map((h) => normalizeHostname(h.trim())).filter(Boolean);
}

export function normalizeHostname(host: string): string {
  let h = host.toLowerCase().trim();
  const colon = h.indexOf(":");
  if (colon > -1) h = h.slice(0, colon);
  if (h.startsWith("www.")) h = h.slice(4);
  return h;
}

export function isPlatformHost(host: string | null | undefined): boolean {
  if (!host) return true;
  const normalized = normalizeHostname(host);
  return getPlatformHosts().includes(normalized);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export function isValidCustomHostname(hostname: string): boolean {
  const h = normalizeHostname(hostname);
  if (!h || h.length < 3) return false;
  if (h.includes(" ")) return false;
  if (getPlatformHosts().includes(h)) return false;
  return /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(h);
}
