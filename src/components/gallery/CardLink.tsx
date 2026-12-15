"use client";

import type { ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { GALLERY_KINDS } from "@/lib/gallery";

/**
 * A card's link to its template page, keeping from the address the draft
 * the host came with (`?draft=`) and the Event filter (`?kind=`, a new
 * draft's occasion). Read in the browser: the filters change the address
 * without the server.
 */
export function CardLink({
  id,
  className,
  children,
}: {
  id: string;
  className: string;
  children: ReactNode;
}) {
  const params = useSearchParams();
  const query = new URLSearchParams();
  const kind = GALLERY_KINDS.find((each) => each === params.get("kind"));
  const draft = params.get("draft");
  if (kind) query.set("kind", kind);
  if (draft) query.set("draft", draft);

  return (
    <Link
      href={`/templates/${id}${query.size ? `?${query}` : ""}`}
      className={className}
    >
      {children}
    </Link>
  );
}
