/** Hostnames that serve the FreshBooked platform (accounts / domains admin). */
export function getPlatformHosts(): string[] {
  const raw =
    process.env.PLATFORM_HOSTS ??
    process.env.PLATFORM_HOST ??
    "localhost:3000,127.0.0.1:3000";
  return raw.split(",").map((h) => normalizeHostname(h.trim())).filter(Boolean);
}

/**
 * Parent domain for auto-provisioned merchant hosts:
 * `{accountId}.store.freshbooked.com`
 */
export function getTenantBaseDomain(): string {
  const raw = process.env.TENANT_BASE_DOMAIN?.trim();
  if (raw) return normalizeHostname(raw);
  return "store.freshbooked.com";
}

/** Default storefront host for an account id (shop.slug). */
export function defaultTenantHostname(accountId: string): string {
  const slug = slugify(accountId);
  return `${slug}.${getTenantBaseDomain()}`;
}

export function isManagedTenantHostname(hostname: string): boolean {
  const h = normalizeHostname(hostname);
  const base = getTenantBaseDomain();
  if (!h.endsWith(`.${base}`)) return false;
  const label = h.slice(0, -(base.length + 1));
  return Boolean(label) && !label.includes(".");
}

/** Local-dev tenant hosts: `{slug}.localhost` (browsers map *.localhost → 127.0.0.1). */
export function isLocalTenantHostname(hostname: string): boolean {
  const h = normalizeHostname(hostname);
  if (!h.endsWith(".localhost")) return false;
  const label = h.slice(0, -".localhost".length);
  return Boolean(label) && !label.includes(".");
}

/** Extract account id from `{slug}.{TENANT_BASE_DOMAIN}` or `{slug}.localhost`, or null. */
export function accountIdFromTenantHostname(hostname: string): string | null {
  const h = normalizeHostname(hostname);
  if (isManagedTenantHostname(h)) {
    return h.slice(0, -(getTenantBaseDomain().length + 1));
  }
  if (isLocalTenantHostname(h)) {
    return h.slice(0, -".localhost".length);
  }
  return null;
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
