import { isProxyableImageUrl, upstreamImageHeaders } from "@/lib/remote-image";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawUrl = searchParams.get("url");
  if (!rawUrl || !isProxyableImageUrl(rawUrl)) {
    return new Response("Invalid image URL.", { status: 400 });
  }

  try {
    const upstream = await fetch(rawUrl, {
      headers: upstreamImageHeaders(rawUrl),
      cache: "force-cache",
      next: { revalidate: 86400 },
    });

    if (!upstream.ok) {
      return new Response("Image not found.", { status: upstream.status });
    }

    const contentType = upstream.headers.get("content-type") ?? "image/jpeg";
    if (!contentType.startsWith("image/")) {
      return new Response("Not an image.", { status: 415 });
    }

    const buffer = await upstream.arrayBuffer();
    return new Response(buffer, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
      },
    });
  } catch {
    return new Response("Could not load image.", { status: 502 });
  }
}
