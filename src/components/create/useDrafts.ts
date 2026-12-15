"use client";

import { useCallback, useEffect, useState } from "react";
import type { Draft } from "@/types/draft";
import { DRAFTS_EVENT, deleteDraft, listDrafts } from "./draft-store";

/** The drafts, newest first; null while loading, and when the browser can't keep any. */
export function useDrafts(): {
  drafts: Draft[] | null;
  remove: (id: string) => Promise<void>;
} {
  const [drafts, setDrafts] = useState<Draft[] | null>(null);

  useEffect(() => {
    let live = true;
    const load = () => {
      listDrafts().then(
        (found) => live && setDrafts(found),
        () => live && setDrafts([]),
      );
    };
    load();
    window.addEventListener(DRAFTS_EVENT, load);
    return () => {
      live = false;
      window.removeEventListener(DRAFTS_EVENT, load);
    };
  }, []);

  const remove = useCallback((id: string) => deleteDraft(id), []);
  return { drafts, remove };
}
