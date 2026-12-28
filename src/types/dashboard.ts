import type { z } from "zod";
import type { packageSchema } from "@/db/schemas/common";
import type {
  replySummarySchema,
  StoredQuestion,
  visibilitySchema,
} from "@/db/schemas/event";
import type { EVENT_KINDS } from "@/db/limits";
import type { Language } from "@/lib/language";
import type { AttentionTag } from "@/types/guests";
import type { ConcertinaSettings, PrintSettings } from "@/types/print";

export type IconName =
  | "home"
  | "envelope"
  | "guests"
  | "seating"
  | "templates"
  | "card"
  | "palette"
  | "brush"
  | "fonts"
  | "pattern"
  | "corners"
  | "printer"
  | "billing"
  | "shield"
  | "settings"
  | "bag"
  | "bell"
  | "pencil"
  | "grip"
  | "eye"
  | "eyeOff"
  | "list"
  | "link"
  | "lock"
  | "copy"
  | "download"
  | "clock"
  | "alert"
  | "globe"
  | "arrowUpRight"
  | "quit"
  | "logout"
  | "arrowLeft"
  | "arrowRight"
  | "calendar"
  | "layers"
  | "plus"
  | "info"
  | "ban"
  | "trash"
  | "leave"
  | "check"
  | "search"
  | "menu"
  | "more"
  | "close"
  | "phone"
  | "desktop"
  | "note"
  | "chevron";

/**
 * The nav is Festio's own structure, so what each entry is *called* lives in
 * the message catalogs and only the key travels with the data. Same for the
 * footer below.
 */
export interface NavItem {
  /** A key in the `Nav` namespace. */
  labelKey: string;
  href: string;
  icon: IconName;
}

/**
 * What an event was bought as. Per event, and it only ever goes up:
 * free → standard → signature (project spec). Also the key into the `Packages`
 * message namespace, which holds each package's name.
 */
export type PackageId = z.infer<typeof packageSchema>;

export interface Package {
  /** In RON; 0 is the free package. */
  price: number;
  seating: boolean;
}

/** An occasion a template suits: the gallery's Event filter. */
export type EventKind = (typeof EVENT_KINDS)[number];

/** Per-invitation visibility (project spec: Hidden / Public / Protected). */
export type Visibility = z.infer<typeof visibilitySchema>;

/**
 * One step in an event's history, on the event's own clock. A guest data
 * deletion keeps the coming / not coming totals it had.
 */
export type HistoryDay =
  | { kind: "frozen" | "reopened"; on: string; by: "host" }
  | {
      kind: "dataDeleted";
      on: string;
      by: "host" | "festio";
      coming: number;
      notComing: number;
    };

export type EventStatus = "active" | "hidden" | "frozen" | "past";

/** What Home's events box needs of an event: small enough to hand to the client. */
export interface HomeEventRow extends Pick<
  DashboardEvent,
  "id" | "title" | "date" | "countdown" | "rsvp" | "expectedGuests"
> {
  status: EventStatus;
  /** Its guest data deleted: the Overview shows what is left. */
  archived: boolean;
  /** The day the guest data went, on the event's clock; null while it is there. */
  deletedOn: string | null;
}

/** What the nav needs of an event: small enough to hand to the client. */
export interface PickerEvent {
  id: string;
  title: string;
  date: string;
  countdown: TimeSpan;
  status: EventStatus;
  /** Past and its data deleted: nothing left to open. */
  archived: boolean;
  /** A template draws its invitation, so there is something to edit, print and show. */
  hasDesign: boolean;
  seatingAvailable: boolean;
  slug: string;
}

/** Worked out from the event's counters: replied = attending + declined. */
export interface RsvpTally {
  replied: number;
  attending: number;
  declined: number;
}

/**
 * A sentence Festio writes from an event's own numbers: the catalog key and
 * the values it is filled with. The wording lives in the catalogs, so it is
 * written in whichever language reads it.
 */
export interface Message {
  key: string;
  values?: Record<string, string | number>;
}

/**
 * A stretch of time as a number and a unit, so it can be written out in the
 * reader's language. Negative is in the past.
 */
export interface TimeSpan {
  value: number;
  unit: "minute" | "hour" | "day" | "week";
}

export interface DashboardEvent {
  id: string;
  title: string;
  /** ISO `YYYY-MM-DD`; the editor computes every deadline from it. */
  date: string;
  /** How far the event is from today; the list does no date maths of its own. */
  countdown: TimeSpan;
  visibility: Visibility;
  package: PackageId;
  /** Which template file draws this invitation; see `src/templates/`. */
  templateId?: string;
  /**
   * The language the invitation itself is written in — RSVP labels, Festio's
   * own section copy, the dates guests read. Never the host's app locale: a
   * host reading Festio in Hungarian may send a Romanian invitation.
   */
  language: Language;
  /** The whole guest link path; unique across Festio. */
  slug: string;
  /** Set only on Protected invitations; min 4 chars, letters or digits. */
  password?: string;
  rsvp: RsvpTally;
  /** The people coming by age and diet, and who answered the host's questions. */
  summary: z.infer<typeof replySummarySchema>;
  /**
   * How many people the host expects. Replies are shown against it, and the
   * hidden reply cap is worked out from it (`replyCap` in `lib/event.ts`).
   */
  expectedGuests: number;
  /** Replies to sort out: names not on the pre-loaded list, or used by more than one reply. */
  needsAttention: number;
  /** Pre-loaded names nobody's reply claims yet; 0 with the list off. */
  waiting: number;
  preloaded: boolean;
  /** The form's stored questions, suggested ones included, archived ones too: their answers still show. */
  questions: StoredQuestion[];
  seatingAvailable: boolean;
  /**
   * The host's own reply-form closing time, `YYYY-MM-DDTHH:MM`. Absent means
   * the default: the day before the event at 00:00.
   */
  repliesCloseAt?: string;
  /** How long until the reply form closes; negative once it has. */
  repliesCloseIn?: TimeSpan;
  /** The guest data (replies, guest list, seating) is deleted: by the host, or the nightly job. */
  dataDeleted: boolean;
  /** What happened to the event, oldest first: freezes, reopens, guest data deletions. */
  history: HistoryDay[];
  /** Closed by the nightly job, the retention window after the event: only the keepsake is left. */
  closed: boolean;
  /** The day the guest data went, on the event's clock; null while it is there. */
  dataDeletedOn: string | null;
  /** The guest data is gone, the invitation kept for the host (view, print, delete). */
  invitationKept: boolean;
  /** Frozen by the host: the reply form is closed and the invitation shows their message instead. */
  frozen?: boolean;
  /** The day it was frozen, on the event's clock. */
  frozenOn?: string;
  /** The host's message to guests, which the invitation page shows once frozen. */
  freezeMessage?: string;
  /** The printable's last saved settings; missing until the first save. */
  print?: PrintSettings;
  /** The same for a Signature printable. */
  concertina?: ConcertinaSettings;
  /** The card's version when read; a save sends it back, so a newer save elsewhere is noticed. */
  version: number;
  /** Goes up with every change to the replies or the list's names: what their caches are keyed by. */
  dataVersion: number;
  /** The invitation card's version (0 before its first save): what the shown invitation is cached by. */
  invitationVersion: number;
}

/** What an invitation editor needs to save to its event: the card's version it opened at, and the confirm's facts. */
export interface InvitationSaving {
  eventId: string;
  /** The invitation card's version (0 before its first save), not the event card's. */
  version: number;
  /** The saved visibility: Hidden saves without the confirm. */
  visibility: Visibility;
  /** Frozen: guests see only the note, so it saves without the confirm too. */
  frozen: boolean;
  /** Replies in so far, for the confirm. */
  replied: number;
  /** The package bought: the Design tab's Type offers the ones above it. */
  package: PackageId;
  /** The template the event is saved on: another one picked in the editor is a change to save. */
  templateId: string;
}

export type NoticeTone =
  | "attention"
  | "deadline"
  | "paused"
  | "hidden"
  | "setup"
  | "deletion"
  | "frozen";

/**
 * A notice's title and body are the event editor's banner texts,
 * `EventPage.<key>Title` and `<key>Body`; its context and action are under
 * `Notices.<key>`. All are filled from the same values.
 */
export interface AttentionNotice extends Message {
  id: string;
  /** The event it is about; its card lists it as a to-do. */
  eventId: string;
  /** Filled in as `{time}`, written out in the reader's language. */
  span?: TimeSpan;
  /** An event's ISO date; its editing cut-off is filled in as `{date}`. */
  eventDate?: string;
  /** A custom reply-form close; when set, `{date}` is this instead. */
  closesAt?: string;
  /** The day the event was frozen, filled in as `{frozenOn}`. */
  frozenOn?: string;
  tone: NoticeTone;
  /** Set once replies pause at the cap: where the host reports a flood. */
  reportHref?: string;
}

export interface RsvpActivity {
  id: string;
  /** The event it came in for. */
  eventId: string;
  initials: string;
  /** Who acted. Absent means the host, who is addressed as "you". */
  actor?: string;
  /**
   * What happened, a key into `Activity`. The sentence names the actor
   * itself — where the name sits is the language's business.
   */
  action: Message;
  /** The event's short name, as the host would say it. */
  event: string;
  /** Anything worth knowing about the reply, as keys into `Activity`. */
  details?: Message[];
  /** What the guest list flags on its people, as it does there. */
  tags: AttentionTag[];
  /** When it happened, counted back from now. */
  when: TimeSpan;
}

export interface FooterColumn {
  /** Keys in the `Footer` namespace — the heading, then each link under it. */
  labelKey: string;
  linkKeys: string[];
}
