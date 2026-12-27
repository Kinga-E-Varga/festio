import type { ReactNode } from "react";
import type { StoredQuestion } from "@/db/schemas/event";
import type { UnsavedCard } from "@/components/invitation/useInvitationSave";
import type { Language } from "@/lib/language";
import type { TemplateType } from "@/lib/gallery";
import type { EventKind, PackageId } from "@/types/dashboard";

export type CreateStep = "invitation" | "details" | "checkout";

export interface DraftDetails {
  title: string;
  slug: string;
  expectedGuests: number | null;
}

/** An event being made, kept in the browser until Checkout. */
export interface Draft {
  id: string;
  /** YYYY-MM-DD; empty until the editor's first card asks for it. */
  date: string;
  /** The invitation's language: the site's to start with, then the editor's. */
  language: Language;
  /** Null until Use this template. */
  templateId: string | null;
  /** The card as an editor sends it, photos as `draft-photo:<key>`. Null until first edited: the editor starts from the template. */
  card: UnsavedCard | null;
  questions: StoredQuestion[] | null;
  /** Key to shrunk photo. */
  photos: Record<string, Blob>;
  /**
   * The work on the other type (simple or modular), kept while the host tries
   * this one, so switching back loses nothing. Never sent: Checkout saves
   * `card` alone.
   */
  kept?: KeptCards;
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

/** A type's card as the host left it, and the template it was on. */
export interface KeptCard {
  templateId: string;
  /** The language its words were written in; older drafts have none: the draft's stands in. */
  language?: Language;
  card: UnsavedCard;
}

export type KeptCards = Partial<Record<UnsavedCard["kind"], KeptCard>>;

/** What an invitation editor gets on a draft: the draft's photos as tries, autosave and Continue. */
export interface DraftEditing {
  /** Each stored photo by a fresh `blob:` URL, the card's values pointing at them. */
  photos: ReadonlyMap<string, Blob>;
  /** Kept after a moment of quiet. `photos` are the editor's tries by URL; only those the card uses are kept. */
  autosave: (
    card: UnsavedCard,
    questions: StoredQuestion[],
    photos: ReadonlyMap<string, Blob>,
    language: Language,
    /** The event's date, changed in the Content tab. */
    date: string,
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
  /** How it is built: a fixed design (`simple`) or sections (`modular`). */
  type: TemplateType;
  package: PackageId;
  eventTypes: readonly EventKind[];
}

/** The Design tab's Type: the templates the host may pick (every one on a draft, those its package covers on a made event), and the way to one of the other type. */
export interface TypeChoice {
  /** A made event's own package; none on a draft. */
  owned?: PackageId;
  templates: Record<string, CreateTemplate>;
  /** Each template's small picture, drawn on the server. */
  pictures: Record<string, ReactNode>;
  /**
   * Another editor's template picked. A draft writes what is waiting, then
   * goes on there; absent on a made event, whose editor opens it unsaved.
   */
  onLeave?: (templateId: string) => void;
  /** On a made event: no prices (its package is paid), and Signature's upgrade below the Type when it isn't covered. */
  upgrade?: ReactNode;
}
