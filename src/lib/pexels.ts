export type PexelsPhotoResult = {
  id: number;
  pageUrl: string;
  photographer: string;
  photographerUrl: string;
  imageUrl: string;
  alt: string;
};

type PexelsSearchResponse = {
  photos: Array<{
    id: number;
    url: string;
    photographer: string;
    photographer_url: string;
    alt: string;
    src: {
      large: string;
      medium: string;
    };
  }>;
};

export function isPexelsConfigured() {
  return Boolean(process.env.PEXELS_API_KEY?.trim());
}

export async function searchPexelsPhotos(
  query: string,
  perPage = 12,
): Promise<{ photos: PexelsPhotoResult[]; error?: string }> {
  const apiKey = process.env.PEXELS_API_KEY?.trim();
  if (!apiKey) {
    return { photos: [], error: "Pexels is not configured. Add PEXELS_API_KEY to your environment." };
  }

  const trimmed = query.trim();
  if (!trimmed) {
    return { photos: [], error: "Enter a search term." };
  }

  const url = new URL("https://api.pexels.com/v1/search");
  url.searchParams.set("query", trimmed);
  url.searchParams.set("per_page", String(Math.min(Math.max(perPage, 1), 30)));
  url.searchParams.set("orientation", "landscape");

  try {
    const res = await fetch(url, {
      headers: { Authorization: apiKey },
      next: { revalidate: 3600 },
    });

    if (res.status === 429) {
      return { photos: [], error: "Pexels rate limit reached. Try again in a few minutes." };
    }

    if (!res.ok) {
      return { photos: [], error: "Could not search Pexels. Check your API key." };
    }

    const data = (await res.json()) as PexelsSearchResponse;
    const photos = data.photos.map((photo) => ({
      id: photo.id,
      pageUrl: photo.url,
      photographer: photo.photographer,
      photographerUrl: photo.photographer_url,
      imageUrl: photo.src.large || photo.src.medium,
      alt: photo.alt || trimmed,
    }));

    return { photos };
  } catch {
    return { photos: [], error: "Could not reach Pexels." };
  }
}
