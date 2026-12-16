"use client";

import Image, { type ImageProps } from "next/image";
import { createContext, useContext, type ReactNode } from "react";

/** Inside a keepsake: photos load straight from `/api/photos`, not through `next/image`. */
const Direct = createContext(false);

/**
 * Wraps a closed event's kept invitation. Its photos are its host's alone, and
 * `next/image` fetches without the host's cookie, so the browser asks for
 * each one itself.
 */
export function DirectPhotos({ children }: { children: ReactNode }) {
  return <Direct value={true}>{children}</Direct>;
}

/** A section's photo: `next/image`, optimized unless inside `DirectPhotos`. */
export function Photo({ alt, ...props }: ImageProps) {
  const direct = useContext(Direct);
  return (
    <Image {...props} alt={alt} unoptimized={direct || props.unoptimized} />
  );
}
