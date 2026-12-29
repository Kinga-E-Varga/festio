"use client";

import Image, { type ImageProps } from "next/image";
import { createContext, useContext, type ReactNode } from "react";

/** How photos load: through `next/image`; straight from `/api/photos`; or straight, with the paper page's pass. */
type Loading = { direct: boolean; pass?: string };

const PhotoLoading = createContext<Loading>({ direct: false });

/**
 * Wraps a closed event's kept invitation. Its photos are its host's alone, and
 * `next/image` fetches without the host's cookie, so the browser asks for
 * each one itself.
 */
export function DirectPhotos({ children }: { children: ReactNode }) {
  return <PhotoLoading value={{ direct: true }}>{children}</PhotoLoading>;
}

/** Wraps the paper page: photos at full size, for print, opened by its pass. */
export function PaperPhotos({
  pass,
  children,
}: {
  pass: string;
  children: ReactNode;
}) {
  return <PhotoLoading value={{ direct: true, pass }}>{children}</PhotoLoading>;
}

/** A section's photo: `next/image`, optimized unless inside `DirectPhotos` or `PaperPhotos`. */
export function Photo({ alt, src, ...props }: ImageProps) {
  const { direct, pass } = useContext(PhotoLoading);
  const stored = typeof src === "string" && src.startsWith("/api/photos/");
  return (
    <Image
      {...props}
      src={pass && stored ? `${src}?pass=${pass}` : src}
      alt={alt}
      unoptimized={direct || props.unoptimized}
    />
  );
}
