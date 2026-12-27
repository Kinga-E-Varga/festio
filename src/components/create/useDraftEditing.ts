"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { StoredQuestion } from "@/db/schemas/event";
import type { UnsavedCard } from "@/components/invitation/useInvitationSave";
import { useRouter } from "@/i18n/navigation";
import { DRAFT_SAVE_DELAY_MS } from "@/lib/config";
import { newId } from "@/lib/id";
import {
  fromDraftPhotos,
  keptPhotos,
  toDraftPhotos,
  withKept,
} from "@/lib/draft";
import type { Language } from "@/lib/language";
import { localPhotosOf } from "@/lib/photos";
import type { Draft, DraftEditing, DraftFailure } from "@/types/draft";
import {
  DraftsUnavailable,
  getDraft,
  putDraft,
  whileWriting,
} from "./draft-store";
import { editorFor, flowFor } from "./links";

/** What the editor changed, waiting for the quiet moment. */
type Pending = Pick<
  Draft,
  "card" | "questions" | "photos" | "language" | "date"
>;

/**
 * The editor on a browser-only draft: loads it (gone: back to `/create`),
 * its photos as fresh `blob:` URLs the card points at, and writes the
 * editor's changes back after `DRAFT_SAVE_DELAY_MS` of quiet. The draft may
 * be on another template: it moves to this one with its first write, so
 * leaving without an edit or Continue leaves it as it was. A write
 * that fails is `failure` (the editor's toast); `continueTo` writes what is
 * waiting and goes on to `/create` only if it was kept. Another tab gave the
 * draft another template meanwhile: nothing is written, and the host goes to
 * that draft's step. `draft` is null until `ready`.
 */
export function useDraftEditing(
  draftId: string,
  templateId: string,
): {
  draft: Draft | null;
  ready: boolean;
  editing: DraftEditing | null;
  moveTo: (templateId: string) => void;
  begin: (date: string, language: Language) => Promise<void>;
  switchTo: (templateId: string) => void;
} & Pick<DraftEditing, "autosave" | "continueTo"> {
  const router = useRouter();
  const [loaded, setLoaded] = useState<{
    draft: Draft;
    photos: ReadonlyMap<string, Blob>;
  } | null>(null);
  /* Each photo's stored key by its URL: one key per Blob for the editor's whole stay. */
  const keys = useRef(new Map<string, string>());
  /* The draft's template as this editor last read or wrote it. */
  const was = useRef<string | null>(null);
  /* The template the editor shows: the page's, or one picked in its Design tab since. */
  const target = useRef(templateId);
  const pending = useRef<Pending | null>(null);
  const timer = useRef<number | undefined>(undefined);
  /* Writes one after another, so an older one never lands last; each answers whether the changes are kept. */
  const writing = useRef<Promise<boolean>>(Promise.resolve(true));
  const [failure, setFailure] = useState<DraftFailure | null>(null);

  useEffect(() => {
    let live = true;
    getDraft(draftId).then(
      (found) => {
        if (!live) return;
        if (!found) {
          router.replace("/create");
          return;
        }
        was.current = found.templateId;
        const urls = new Map<string, string>();
        const photos = new Map<string, Blob>();
        for (const [key, blob] of Object.entries(found.photos)) {
          const url = URL.createObjectURL(blob);
          urls.set(key, url);
          photos.set(url, blob);
          keys.current.set(url, key);
        }
        setLoaded({
          draft: {
            ...found,
            card: found.card && fromDraftPhotos(found.card, urls),
            kept: found.kept && fromDraftPhotos(found.kept, urls),
          },
          photos,
        });
      },
      () => live && router.replace("/create"),
    );
    return () => {
      live = false;
    };
  }, [draftId, router]);

  const flush = useCallback((): Promise<boolean> => {
    window.clearTimeout(timer.current);
    const next = pending.current;
    pending.current = null;
    if (!next) return writing.current;
    /* Read again: the cart or another tab may have changed the rest of it. */
    writing.current = whileWriting(
      writing.current.then(async () => {
        try {
          const current = await getDraft(draftId, { inWrite: true });
          /* Removed from the cart meanwhile: `/create` says so. */
          if (!current) return true;
          if (current.templateId !== was.current) {
            router.replace(flowFor(draftId));
            return false;
          }
          /* The other type's work stays, with its photos, until Checkout. */
          const kept = next.card ? withKept(current, next.card) : current.kept;
          await putDraft({
            ...current,
            ...next,
            photos: { ...keptPhotos(current.photos, kept), ...next.photos },
            kept,
            templateId: target.current,
          });
          was.current = target.current;
          return true;
        } catch (error) {
          setFailure({
            reason:
              error instanceof DraftsUnavailable
                ? "noStorage"
                : "draftSaveFailed",
          });
          return false;
        }
      }),
    );
    return writing.current;
  }, [draftId, router]);

  /* A reload or a closed tab soon after an edit still keeps it, as far as the browser lets it. */
  useEffect(() => {
    function hidden() {
      if (document.visibilityState === "hidden") void flush();
    }
    document.addEventListener("visibilitychange", hidden);
    return () => {
      document.removeEventListener("visibilitychange", hidden);
      void flush();
    };
  }, [flush]);

  const autosave = useCallback(
    (
      card: UnsavedCard,
      questions: StoredQuestion[],
      photos: ReadonlyMap<string, Blob>,
      language: Language,
      date: string,
    ) => {
      const swap = new Map<string, string>();
      const kept: Record<string, Blob> = {};
      for (const url of localPhotosOf(card)) {
        const blob = photos.get(url);
        if (!blob) continue;
        const key = keys.current.get(url) ?? newId();
        keys.current.set(url, key);
        swap.set(url, key);
        kept[key] = blob;
      }
      pending.current = {
        card: toDraftPhotos(card, swap),
        questions,
        photos: kept,
        language,
        date,
      };
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(
        () => void flush(),
        DRAFT_SAVE_DELAY_MS,
      );
    },
    [flush],
  );

  /**
   * A template picked in the modular editor's Design tab, switched on screen:
   * the next write moves the draft to it, and the address follows without a
   * reload, so reopening the page opens it.
   */
  const moveTo = useCallback((id: string) => {
    target.current = id;
    const { pathname, search } = window.location;
    window.history.replaceState(
      null,
      "",
      pathname.replace(/\/templates\/[^/]+\/edit/, `/templates/${id}/edit`) +
        search,
    );
  }, []);

  /**
   * The editor's first card: the event's date and the invitation's language,
   * written at once (after any write still running), then the editor draws
   * with them.
   */
  const begin = useCallback(
    async (date: string, language: Language) => {
      writing.current = whileWriting(
        writing.current.then(async () => {
          try {
            const current = await getDraft(draftId, { inWrite: true });
            /* Removed in another tab: `/create` says so. */
            if (!current) {
              router.replace(flowFor(draftId));
              return false;
            }
            await putDraft({ ...current, date, language });
            return true;
          } catch (error) {
            setFailure({
              reason:
                error instanceof DraftsUnavailable
                  ? "noStorage"
                  : "draftSaveFailed",
            });
            return false;
          }
        }),
      );
      if (await writing.current) {
        setLoaded(
          (was) => was && { ...was, draft: { ...was.draft, date, language } },
        );
      }
    },
    [draftId, router],
  );

  /** Another type's template picked: what is waiting is written, then on to its editor. */
  const switchTo = useCallback(
    (id: string) => {
      void flush().then((kept) => {
        if (kept) router.push(editorFor({ id: draftId }, id));
      });
    },
    [flush, router, draftId],
  );

  const continueTo = useCallback(() => {
    void flush().then((kept) => {
      if (kept) router.push(flowFor(draftId));
    });
  }, [flush, router, draftId]);

  const photos = loaded?.photos;
  const editing = useMemo(
    () => (photos ? { photos, autosave, continueTo, failure } : null),
    [photos, autosave, continueTo, failure],
  );

  return {
    draft: loaded?.draft ?? null,
    ready: loaded !== null,
    editing,
    autosave,
    continueTo,
    moveTo,
    begin,
    switchTo,
  };
}
