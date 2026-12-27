/** A draft's plain logic: which step is open, what is allowed, and how its photos are named. */
import { EXPECTED_GUESTS_MAX } from "@/lib/config";
import { TITLE_MAX, TITLE_MIN } from "@/db/limits";
import { todayIn } from "@/lib/event";
import { replacePhotos } from "@/lib/photos";
import { isValidSlug } from "@/lib/slug";
import type {
  CreateStep,
  Draft,
  DraftDetails,
  KeptCard,
  KeptCards,
} from "@/types/draft";
import type { UnsavedCard } from "@/components/invitation/useInvitationSave";
import type { PackageId } from "@/types/dashboard";

/** What a draft's photo values start with, in place of a `blob:` address. */
export const DRAFT_PHOTO = "draft-photo:";

/** Whether the details are complete: each limit the server will check. */
export function detailsComplete(details: DraftDetails): boolean {
  const title = details.title.trim().length;
  const { expectedGuests } = details;
  return (
    title >= TITLE_MIN &&
    title <= TITLE_MAX &&
    isValidSlug(details.slug) &&
    expectedGuests !== null &&
    Number.isInteger(expectedGuests) &&
    expectedGuests >= 1 &&
    expectedGuests <= EXPECTED_GUESTS_MAX
  );
}

/** The step to open. `template` is null when it is gone or not chosen. */
export function draftStep(
  draft: Draft | null,
  template: { package: PackageId } | null,
  signedIn: boolean,
): CreateStep {
  if (!draft?.date) return "invitation";
  if (!draft.templateId || !draft.card || !template) return "invitation";
  if (!draft.invitationDone && !detailsComplete(draft.details)) {
    return "invitation";
  }
  if (!signedIn || !detailsComplete(draft.details)) return "details";
  return "checkout";
}

/** A real date after today on the event's clock, as the server's `datePast` refusal has it. */
export function dateAllowed(
  date: string,
  timeZone: string,
  now: Date,
): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  if (parsed.toISOString().slice(0, 10) !== date) return false;
  return date > todayIn(timeZone, now);
}

/** `values` with each picked photo's `blob:` address swapped for its stored key. */
export function toDraftPhotos<T>(
  values: T,
  urlToKey: ReadonlyMap<string, string>,
): T {
  const swap = new Map(
    [...urlToKey].map(([url, key]) => [url, DRAFT_PHOTO + key]),
  );
  return replacePhotos(values, swap);
}

/** `values` with each stored key swapped back for a live `blob:` address. */
export function fromDraftPhotos<T>(
  values: T,
  keyToUrl: ReadonlyMap<string, string>,
): T {
  const swap = new Map(
    [...keyToUrl].map(([key, url]) => [DRAFT_PHOTO + key, url]),
  );
  return replacePhotos(values, swap);
}

/**
 * The one unfinished draft Create opens (the newest whose name, link and
 * guests aren't done), and any older unfinished ones, to remove. A draft in
 * the cart, or made at a checkout that stopped, is neither.
 */
export function openDraft(drafts: readonly Draft[]): {
  open: Draft | null;
  stale: Draft[];
} {
  const [open = null, ...stale] = drafts
    .filter((each) => !each.eventId && !detailsComplete(each.details))
    .sort((a, b) => b.updatedAt - a.updatedAt);
  return { open, stale };
}

/** A card's words moving to another template: only those that differ from the old template's samples. */
export function ownValues(
  values: Record<string, string>,
  samples: Record<string, string>,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(values).filter(([id, value]) => value !== samples[id]),
  );
}

/**
 * The other type's work once `next` is written: the card being left, when
 * `next` is of the other type (simple or modular), joins what was kept.
 */
export function withKept(
  current: Pick<Draft, "card" | "templateId" | "kept" | "language">,
  next: UnsavedCard,
): KeptCards | undefined {
  const { card, templateId, language } = current;
  const kept: KeptCards = { ...current.kept };
  if (card && templateId && card.kind !== next.kind) {
    kept[card.kind] = { templateId, card, language };
  }
  /* The type being written is the draft's own card now, not a kept one. */
  delete kept[next.kind];
  return Object.keys(kept).length > 0 ? kept : undefined;
}

/** The work a type's editor starts from: the draft's own card when it is of that type, else the kept one. */
export function ownCard(
  draft: Pick<Draft, "card" | "templateId" | "kept" | "language">,
  kind: UnsavedCard["kind"],
): KeptCard | null {
  if (draft.card?.kind === kind && draft.templateId) {
    const { templateId, card, language } = draft;
    return { templateId, card, language };
  }
  return draft.kept?.[kind] ?? null;
}

/** The stored photos a kept card still points at. */
export function keptPhotos(
  photos: Record<string, Blob>,
  kept: KeptCards | undefined,
): Record<string, Blob> {
  const text = JSON.stringify(
    Object.values(kept ?? {}).map(({ card }) => card),
  );
  return Object.fromEntries(
    Object.entries(photos).filter(([key]) =>
      text.includes(JSON.stringify(DRAFT_PHOTO + key)),
    ),
  );
}
