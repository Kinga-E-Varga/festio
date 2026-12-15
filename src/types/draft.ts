import type { StoredQuestion } from "@/db/schemas/event";
import type { UnsavedCard } from "@/components/invitation/useInvitationSave";
import type { Language } from "@/lib/language";
import type { EventKind, PackageId } from "@/types/dashboard";

export type CreateStep = "when" | "invitation" | "details" | "checkout";

export interface DraftDetails {
  title: string;
  slug: string;
  expectedGuests: number | null;
}

/** An event being made, kept in the browser until Checkout. */
export interface Draft {
  id: string;
  /** YYYY-MM-DD, step 1. */
  date: string;
  /** The invitation's language, step 1: the site's to start with. */
  language: Language;
  /** Null until Use this template. */
  templateId: string | null;
  /** The card as an editor sends it, photos as `draft-photo:<key>`. Null until first edited: the editor starts from the template. */
  card: UnsavedCard | null;
  questions: StoredQuestion[] | null;
  /** Key to shrunk photo. */
  photos: Record<string, Blob>;
  /** Step 2's Continue was pressed: step 3 opens. Older drafts have none; their done details stand in. */
  invitationDone?: boolean;
  details: DraftDetails;
  /** When its details were first done, milliseconds: it joined the cart (`draftReady`). Older drafts have none: `createdAt` stands in. */
  readyAt?: number;
  /** Set once `createEvent` succeeded: Checkout resumes from the upload. */
  eventId?: string;
  /** Milliseconds. */
  createdAt: number;
  updatedAt: number;
}

/** What an invitation editor gets on a draft: the draft's photos as tries, autosave and Continue. */
export interface DraftEditing {
  /** Each stored photo by a fresh `blob:` URL, the card's values pointing at them. */
  photos: ReadonlyMap<string, Blob>;
  /** Kept after a moment of quiet. `photos` are the editor's tries by URL; only those the card uses are kept. */
  autosave: (
    card: UnsavedCard,
    questions: StoredQuestion[],
    photos: ReadonlyMap<string, Blob>,
  ) => void;
  /** Writes what is waiting, then on to `/create`; stays if it wasn't kept. */
  continueTo: () => void;
  /** The last write that failed, a new object each time: the editor's toast. */
  failure: DraftFailure | null;
}

/** Why a draft's changes weren't kept: a `Create` message. */
export interface DraftFailure {
  reason: "noStorage" | "draftSaveFailed";
}

/** What Create knows of each template, sent by its page. */
export interface CreateTemplate {
  id: string;
  name: string;
  /** Card (`simple`) or Website (`modular`). */
  type: "simple" | "modular";
  package: PackageId;
  eventTypes: readonly EventKind[];
}
