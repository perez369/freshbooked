export type VercelDnsRecord = {
  type: string;
  name: string;
  value: string;
  purpose: string;
};

export type VercelVerificationChallenge = {
  type: string;
  domain: string;
  value: string;
  reason: string;
};

export type VercelProjectDomain = {
  name: string;
  apexName: string;
  verified: boolean;
  verification?: VercelVerificationChallenge[];
};

export type VercelDomainConfig = {
  misconfigured: boolean;
  configuredBy: string | null;
  recommendedIPv4?: { rank: number; value: string[] }[];
  recommendedCNAME?: { rank: number; value: string }[];
};

/** Current Vercel apex fallback when config API has no recommendation yet. */
const VERCEL_APEX_A_FALLBACK = "216.198.79.1";
const VERCEL_CNAME_FALLBACK = "cname.vercel-dns.com";
/** Older anycast targets Vercel still returns from /config for some projects. */
const LEGACY_VERCEL_APEX_IPS = new Set(["76.76.21.21", "76.76.21.164"]);

function firstRecommendedIpv4(config?: VercelDomainConfig | null): string | null {
  const entries = config?.recommendedIPv4 ?? [];
  for (const entry of entries) {
    const value = entry?.value?.[0];
    if (typeof value === "string" && value.trim()) {
      const ip = value.trim();
      if (LEGACY_VERCEL_APEX_IPS.has(ip)) continue;
      return ip;
    }
  }
  return null;
}

function firstRecommendedCname(config?: VercelDomainConfig | null): string | null {
  const entries = config?.recommendedCNAME ?? [];
  for (const entry of entries) {
    const value = entry?.value;
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}

function token(): string {
  return (process.env.VERCEL_TOKEN ?? "").trim();
}

function projectId(): string {
  return (process.env.VERCEL_PROJECT_ID ?? "").trim();
}

function teamId(): string | null {
  const id = (process.env.VERCEL_TEAM_ID ?? "").trim();
  return id || null;
}

export function isVercelDomainsConfigured(): boolean {
  return Boolean(token() && projectId());
}

function apiUrl(path: string): string {
  const url = new URL(`https://api.vercel.com${path}`);
  const team = teamId();
  if (team) url.searchParams.set("teamId", team);
  return url.toString();
}

async function vercelFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<{ ok: true; data: T } | { ok: false; status: number; error: string }> {
  const key = token();
  if (!key || !projectId()) {
    return {
      ok: false,
      status: 0,
      error: "Vercel domains are not configured. Set VERCEL_TOKEN and VERCEL_PROJECT_ID.",
    };
  }

  const res = await fetch(apiUrl(path), {
    ...init,
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    const body = await res.text();
    let message = `Vercel API ${res.status}`;
    try {
      const parsed = JSON.parse(body) as { error?: { message?: string } };
      if (parsed.error?.message) message = parsed.error.message;
    } catch {
      if (body) message = body.slice(0, 240);
    }
    return { ok: false, status: res.status, error: message };
  }

  if (res.status === 204) {
    return { ok: true, data: undefined as T };
  }

  const data = (await res.json()) as T;
  return { ok: true, data };
}

export async function addProjectDomain(hostname: string) {
  const project = projectId();
  return vercelFetch<VercelProjectDomain>(`/v10/projects/${encodeURIComponent(project)}/domains`, {
    method: "POST",
    body: JSON.stringify({ name: hostname }),
  });
}

export async function getProjectDomain(hostname: string) {
  const project = projectId();
  return vercelFetch<VercelProjectDomain>(
    `/v9/projects/${encodeURIComponent(project)}/domains/${encodeURIComponent(hostname)}`,
  );
}

export async function verifyProjectDomain(hostname: string) {
  const project = projectId();
  return vercelFetch<VercelProjectDomain>(
    `/v9/projects/${encodeURIComponent(project)}/domains/${encodeURIComponent(hostname)}/verify`,
    { method: "POST" },
  );
}

export async function removeProjectDomain(hostname: string) {
  const project = projectId();
  return vercelFetch<void>(
    `/v9/projects/${encodeURIComponent(project)}/domains/${encodeURIComponent(hostname)}`,
    { method: "DELETE" },
  );
}

export async function getDomainConfig(hostname: string) {
  return vercelFetch<VercelDomainConfig>(`/v6/domains/${encodeURIComponent(hostname)}/config`);
}

/** Host labels for DNS “Name” fields (e.g. `@` for apex, `book` for book.example.com). */
export function dnsRecordName(hostname: string, recordHost: string): string {
  const host = hostname.toLowerCase();
  const record = recordHost.toLowerCase().replace(/\.$/, "");
  if (record === host) return "@";
  if (record.endsWith(`.${host}`)) {
    return record.slice(0, -(host.length + 1)) || "@";
  }
  return record;
}

export function isLikelyApexHostname(hostname: string): boolean {
  return hostname.split(".").length === 2;
}

/**
 * DNS records the merchant should add. Prefers Vercel’s recommended config when available,
 * then falls back to the standard apex A / subdomain CNAME pattern.
 */
export function buildDnsInstructions(options: {
  hostname: string;
  config?: VercelDomainConfig | null;
  verification?: VercelVerificationChallenge[] | null;
}): VercelDnsRecord[] {
  const { hostname, config, verification } = options;
  const records: VercelDnsRecord[] = [];

  const ipv4 = firstRecommendedIpv4(config);
  const cname = firstRecommendedCname(config);

  if (isLikelyApexHostname(hostname)) {
    records.push({
      type: "A",
      name: "@",
      value: ipv4 || VERCEL_APEX_A_FALLBACK,
      purpose: "Point your domain at FreshBooked (Vercel)",
    });
  } else {
    records.push({
      type: "CNAME",
      name: dnsRecordName(hostname, hostname),
      value: cname || VERCEL_CNAME_FALLBACK,
      purpose: "Point this hostname at FreshBooked (Vercel)",
    });
  }

  for (const challenge of verification ?? []) {
    if (!challenge.value) continue;
    records.push({
      type: challenge.type || "TXT",
      name: dnsRecordName(hostname, challenge.domain || hostname),
      value: challenge.value,
      purpose: challenge.reason || "Prove you own this domain (Vercel verification)",
    });
  }

  return records;
}
