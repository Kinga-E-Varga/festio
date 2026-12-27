"use client";

import { saveInvitation } from "@/actions/invitation";
import { createEvent } from "@/actions/new-event";
import { UploadRefused, uploadPhoto } from "@/components/modular/upload-photos";
import type { SaveError } from "@/db/writes/save";
import { orFailed } from "@/lib/action";
import { DRAFT_PHOTO, fromDraftPhotos } from "@/lib/draft";
import { inputOf } from "@/lib/questions";
import type { Draft } from "@/types/draft";
import { deleteDraft, putDraft } from "./draft-store";

/** Each photo key the card still points at, as `draft-photo:<key>`. */
function usedPhotoKeys(draft: Draft): string[] {
  const text = JSON.stringify(draft.card);
  return Object.keys(draft.photos).filter((key) =>
    text.includes(JSON.stringify(DRAFT_PHOTO + key)),
  );
}

/** A thrown upload as its `SaveErrors` reason. */
function reasonOf(error: unknown): SaveError {
  return error instanceof UploadRefused ? error.reason : "failed";
}

/**
 * Turns a draft into a real event, at Checkout: the event, then the
 * card's photos, then the invitation, then the draft goes. Each step is
 * kept in the draft as it passes (the event's id, each photo's stored
 * path), so a try that stopped half way goes on from there; the event
 * takes the draft's id, so even a lost answer never makes a second one. A failure comes with the draft as far as it got,
 * for the caller to keep in memory: a write to the store may have failed.
 */
export async function finishDraft(
  draft: Draft,
  timeZone: string,
): Promise<{ eventId: string } | { error: SaveError; draft: Draft }> {
  const { templateId, card, details } = draft;
  if (!templateId || !card || details.expectedGuests === null) {
    return { error: "invalid", draft };
  }
  let current = draft;

  if (!current.eventId) {
    const made = await orFailed(
      createEvent(
        {
          title: details.title,
          slug: details.slug,
          expectedGuests: details.expectedGuests,
          date: draft.date,
          language: draft.language,
          timeZone,
          templateId,
        },
        draft.id,
      ),
    );
    if (!made.success) return { error: made.error, draft };
    current = { ...current, eventId: made.data.eventId };
    /* Kept before anything else: a retry must find the event, not make another. */
    await putDraft(current).catch(() => {});
  }
  const eventId = current.eventId as string;

  /* One at a time; the ones stored are kept in the draft even when a later one fails. */
  const paths = new Map<string, string>();
  let refused: SaveError | null = null;
  for (const key of usedPhotoKeys(current)) {
    try {
      paths.set(key, await uploadPhoto(eventId, current.photos[key], key));
    } catch (error) {
      refused = reasonOf(error);
      break;
    }
  }
  if (paths.size > 0) {
    const photos = { ...current.photos };
    for (const key of paths.keys()) delete photos[key];
    current = {
      ...current,
      card: fromDraftPhotos(current.card, paths),
      photos,
    };
    await putDraft(current).catch(() => {});
  }
  if (refused) return { error: refused, draft: current };

  const saved = await orFailed(
    saveInvitation(eventId, {
      card: { ...(current.card ?? card), version: 0 },
      questions: current.questions?.map(inputOf),
      /* The event may be from an earlier try: the host can have changed these since. */
      language: current.language,
      templateId,
    }),
  );
  /*
   * `stale`: an earlier try saved it, and only the answer was lost. The
   * event is under the draft's own id, so only this draft's tries can have
   * saved its invitation, even one whose `eventId` never reached the draft.
   */
  if (!saved.success && saved.error !== "stale") {
    return { error: saved.error, draft: current };
  }

  await deleteDraft(draft.id).catch(() => {});
  return { eventId };
}
