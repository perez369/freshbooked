"use client";

import { useState } from "react";
import { remoteImageSrc } from "@/lib/remote-image";

export function RemoteImage(props: {
  src: string | null | undefined;
  alt?: string;
  className?: string;
  fallback: React.ReactNode;
}) {
  const { src, alt = "", className = "", fallback } = props;
  const [failed, setFailed] = useState(false);

  const resolvedSrc = remoteImageSrc(src);
  if (!resolvedSrc || failed) {
    return <>{fallback}</>;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={resolvedSrc}
      alt={alt}
      className={className}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  );
}
