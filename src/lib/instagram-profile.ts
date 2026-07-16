export type InstagramProfile = {
  username: string;
  profileImageUrl: string | null;
};

const IG_APP_ID = "936619743392459";
const IG_ASBD_ID = "129477";

const BROWSER_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export function normalizeInstagramHandle(raw: string): string | null {
  let value = raw.trim();
  if (!value) return null;

  const urlMatch = value.match(/instagram\.com\/([A-Za-z0-9._]+)/i);
  if (urlMatch) value = urlMatch[1];

  value = value.replace(/^@/, "").replace(/\/+$/, "");
  if (!/^[A-Za-z0-9._]{1,30}$/.test(value)) return null;
  return value;
}

function decodeHtmlEntities(value: string) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function instagramApiHeaders(username: string): HeadersInit {
  return {
    "User-Agent": BROWSER_USER_AGENT,
    Accept: "*/*",
    "Accept-Language": "en-US,en;q=0.9",
    "X-IG-App-ID": IG_APP_ID,
    "X-ASBD-ID": IG_ASBD_ID,
    "X-Requested-With": "XMLHttpRequest",
    "Sec-Fetch-Site": "same-origin",
    "Sec-Fetch-Mode": "cors",
    "Sec-Fetch-Dest": "empty",
    Referer: `https://www.instagram.com/${username}/`,
    Origin: "https://www.instagram.com",
  };
}

function extractMetaContent(html: string, property: string): string | null {
  const patterns = [
    new RegExp(`property=["']${property}["'][^>]+content=["']([^"']+)["']`, "i"),
    new RegExp(`content=["']([^"']+)["'][^>]+property=["']${property}["']`, "i"),
    new RegExp(`${property}["']\\s+content=["']([^"']+)["']`, "i"),
  ];
  for (const pattern of patterns) {
    const match = pattern.exec(html);
    if (match?.[1]) return decodeHtmlEntities(match[1]);
  }
  return null;
}

type InstagramApiUser = {
  username?: string;
  profile_pic_url_hd?: string;
  profile_pic_url?: string;
};

async function fetchViaWebProfileApi(username: string): Promise<InstagramProfile | null> {
  const res = await fetch(
    `https://www.instagram.com/api/v1/users/web_profile_info/?username=${encodeURIComponent(username)}`,
    {
      headers: instagramApiHeaders(username),
      signal: AbortSignal.timeout(12_000),
      cache: "no-store",
    },
  );

  if (!res.ok) return null;

  const json = (await res.json()) as {
    data?: { user?: InstagramApiUser };
    message?: string;
  };

  const user = json.data?.user;
  if (!user?.username) return null;

  return {
    username: user.username,
    profileImageUrl: user.profile_pic_url_hd || user.profile_pic_url || null,
  };
}

async function fetchViaOpenGraph(username: string): Promise<InstagramProfile | null> {
  const res = await fetch(`https://www.instagram.com/${encodeURIComponent(username)}/`, {
    headers: {
      "User-Agent": BROWSER_USER_AGENT,
      Accept: "text/html,application/xhtml+xml",
      "Accept-Language": "en-US,en;q=0.9",
      "Sec-Fetch-Site": "none",
      "Sec-Fetch-Mode": "navigate",
      "Sec-Fetch-Dest": "document",
    },
    signal: AbortSignal.timeout(12_000),
    cache: "no-store",
  });

  if (!res.ok) return null;

  const html = await res.text();
  const profileImageUrl = extractMetaContent(html, "og:image");
  if (!profileImageUrl) return null;

  return { username, profileImageUrl };
}

export async function resolveInstagramProfile(
  rawHandle: string,
): Promise<{ profile: InstagramProfile | null; error?: string }> {
  const username = normalizeInstagramHandle(rawHandle);
  if (!username) {
    return { profile: null, error: "Enter a valid Instagram handle." };
  }

  try {
    const viaApi = await fetchViaWebProfileApi(username);
    if (viaApi) return { profile: viaApi };
  } catch {
    // fall through
  }

  try {
    const viaOg = await fetchViaOpenGraph(username);
    if (viaOg) return { profile: viaOg };
  } catch {
    // fall through
  }

  return {
    profile: null,
    error: `Could not find a public Instagram profile for @${username}. Check the handle and try again.`,
  };
}
