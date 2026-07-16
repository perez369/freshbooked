function isPrivateHostname(hostname: string) {
  const host = hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost")) return true;
  if (host === "127.0.0.1" || host === "::1") return true;
  if (host.startsWith("10.")) return true;
  if (host.startsWith("192.168.")) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(host)) return true;
  return false;
}

export function isProxyableImageUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:") return false;
    if (isPrivateHostname(url.hostname)) return false;
    return true;
  } catch {
    return false;
  }
}

export function remoteImageSrc(raw: string | null | undefined): string | null {
  if (!raw?.trim()) return null;
  const value = raw.trim();
  if (isProxyableImageUrl(value)) {
    return `/api/remote-image?url=${encodeURIComponent(value)}`;
  }
  return value;
}

export function upstreamImageHeaders(imageUrl: string): HeadersInit {
  const host = new URL(imageUrl).hostname.toLowerCase();
  const headers: HeadersInit = {
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    Accept: "image/*,*/*;q=0.8",
  };
  if (host.includes("cdninstagram.com") || host.includes("fbcdn.net")) {
    headers.Referer = "https://www.instagram.com/";
  }
  return headers;
}
