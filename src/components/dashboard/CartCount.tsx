"use client";

import { useDrafts } from "@/components/create/useDrafts";
import { draftReady } from "@/lib/cart";

/**
 * The cart's count bubble: how many events in this browser are ready to
 * check out (`draftReady`), read in the browser, as drafts never reach the
 * server. None at 0. The look is the caller's, the same as its bar's other
 * counts.
 */
export function CartCount({ className }: { className: string }) {
  const { drafts } = useDrafts();
  const count = drafts?.filter(draftReady).length ?? 0;
  if (!count) return null;
  return (
    <span aria-hidden="true" className={className}>
      {count}
    </span>
  );
}
