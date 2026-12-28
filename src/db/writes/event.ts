import {
  FieldValue,
  Timestamp,
  type DocumentReference,
  type DocumentSnapshot,
  type Transaction,
} from "firebase-admin/firestore";
import { db } from "@/db/admin";
import { paths } from "@/db/paths";
import { parseSnap } from "@/db/reads/parse";
import {
  eventSchema,
  type EventDoc,
  type EventSettings,
} from "@/db/schemas/event";
import type { ConcertinaSettings, PrintSettings } from "@/types/print";
import { expectVersion, SaveRefused } from "@/db/writes/save";
import { countsOf, readCountInputs } from "@/db/writes/counts";
import { blockSlug, prepareClaim } from "@/db/writes/slugs";
import { SLUG_BLOCK_DAYS } from "@/lib/config";
import { addDays, defaultReplyClose, pastOn, todayIn } from "@/lib/event";
import { EMPTY_SUMMARY } from "@/lib/guests";
import { isReservedSlug } from "@/lib/slug";

/**
 * The host's own event card, read inside a transaction. Missing, failing its
 * schema or someone else's, the save stops as not found; a closed event (the
 * keepsake) can't be changed at all, and with `guestData` (the guest list's
 * saves) neither can one whose guest data is deleted. Every host save starts
 * here.
 */
export async function ownEvent(
  tx: Transaction,
  hostId: string,
  eventId: string,
  { guestData = false }: { guestData?: boolean } = {},
): Promise<{ ref: DocumentReference; doc: EventDoc }> {
  const ref = db.doc(paths.event(eventId));
  const doc = ownedCard(await tx.get(ref), hostId);
  if (guestData && doc.dataDeleted) throw new SaveRefused("notAllowed");
  return { ref, doc };
}

/**
 * The same card, read plainly, for an action that needs one of its fields
 * before its save (the link check, the invitation's template). The save's
 * own `ownEvent` still checks it again inside its transaction.
 */
export async function readOwnEvent(
  hostId: string,
  eventId: string,
): Promise<EventDoc> {
  return ownedCard(await db.doc(paths.event(eventId)).get(), hostId);
}

/**
 * From the day after the event, unless it is frozen, the invitation, its
 * print settings and Event settings are read only. The guest list isn't: it
 * stays open until its data is deleted.
 */
export function refusePast(doc: EventDoc, now: Date): void {
  if (!doc.frozen && pastOn(doc, now)) throw new SaveRefused("notAllowed");
}

function ownedCard(snap: DocumentSnapshot, hostId: string): EventDoc {
  const doc = parseSnap(eventSchema, snap);
  if (!doc || doc.hostId !== hostId) throw new SaveRefused("notFound");
  if (doc.closedAt) throw new SaveRefused("notAllowed");
  return doc;
}

/**
 * Saves Event settings: the rules the form shows, checked again on the
 * event's own clock, then the ten fields and the next version. Leaving
 * Hidden needs the host's email confirmed: `emailVerified` asks Firebase
 * (never the `users` card's flag), and only a save leaving Hidden calls it.
 */
export async function writeEventSettings(
  hostId: string,
  eventId: string,
  input: EventSettings,
  now: Date,
  emailVerified: () => Promise<boolean>,
): Promise<{ version: number }> {
  return db.runTransaction(async (tx) => {
    const { ref, doc } = await ownEvent(tx, hostId, eventId);
    refusePast(doc, now);
    expectVersion(doc, input.version);
    if (
      doc.visibility === "hidden" &&
      input.visibility !== "hidden" &&
      !(await emailVerified())
    ) {
      throw new SaveRefused("unverified");
    }
    /* From the event day on, the date stays put; while frozen, it changes only with Reopen. */
    const locked = !!doc.frozen || todayIn(doc.timeZone, now) >= doc.date;
    if (locked && input.date !== doc.date) throw new SaveRefused("dateLocked");
    /* Replies may pass the number and it can always go up; it just can't be lowered below them. */
    const replied = doc.counts.coming + doc.counts.notComing;
    if (
      input.expectedGuests < doc.expectedGuests &&
      input.expectedGuests < replied
    ) {
      throw new SaveRefused("expectedTooLow");
    }
    if (
      input.repliesCloseAt &&
      new Date(input.repliesCloseAt) > defaultReplyClose(input.date)
    ) {
      throw new SaveRefused("closeTooLate");
    }

    /* A new link is claimed; the old one stays blocked for a while, still this event's. */
    if (input.slug !== doc.slug && isReservedSlug(input.slug)) {
      throw new SaveRefused("invalid");
    }
    const claim =
      input.slug !== doc.slug
        ? await prepareClaim(tx, input.slug, { eventId, hostId, now })
        : undefined;
    if (claim === null) throw new SaveRefused("slugTaken");
    if (claim) {
      claim();
      blockSlug(tx, doc.slug, addDays(now, SLUG_BLOCK_DAYS));
    }

    const version = doc.version + 1;
    tx.update(ref, {
      title: input.title,
      date: input.date,
      repliesCloseAt: input.repliesCloseAt ?? FieldValue.delete(),
      slug: input.slug,
      visibility: input.visibility,
      password: input.password ?? FieldValue.delete(),
      expectedGuests: input.expectedGuests,
      preloaded: input.preloaded,
      version,
    });
    return { version };
  });
}

/**
 * Freezes an event before its day starts: its invitation shows the host's
 * message instead, and replies close. A form-free action, so the version
 * stays as it is.
 */
export async function writeFreeze(
  hostId: string,
  eventId: string,
  message: string,
  now: Date,
): Promise<void> {
  await db.runTransaction(async (tx) => {
    const { ref, doc } = await ownEvent(tx, hostId, eventId);
    if (doc.frozen || todayIn(doc.timeZone, now) >= doc.date) {
      throw new SaveRefused("notAllowed");
    }
    const at = Timestamp.fromDate(now);
    tx.update(ref, {
      frozen: { message, at },
      history: [...doc.history, { kind: "frozen", at, by: "host" }],
    });
  });
}

/** Changes a frozen event's message to guests; when it was frozen stays. */
export async function writeFreezeMessage(
  hostId: string,
  eventId: string,
  message: string,
): Promise<void> {
  await db.runTransaction(async (tx) => {
    const { ref, doc } = await ownEvent(tx, hostId, eventId);
    if (!doc.frozen) throw new SaveRefused("notAllowed");
    tx.update(ref, { frozen: { ...doc.frozen, message } });
  });
}

/**
 * Takes a freeze back, any time, on `date`: a day still to come. A new date
 * sends a custom reply close back to the default. A frozen event whose guest
 * data was deleted reopens empty. With `freshStart`, the replies sent before
 * the freeze go in the same transaction, the counters start again from the
 * list alone and the questions can change again; the pre-loaded list and the
 * seating chart stay, the host's own planning. Not a guest data deletion:
 * only the reopen goes into the history. The next version, as the date is
 * Event settings' field.
 */
export async function writeReopen(
  hostId: string,
  eventId: string,
  now: Date,
  { date, freshStart = false }: { date: string; freshStart?: boolean },
): Promise<void> {
  await db.runTransaction(async (tx) => {
    const { ref, doc } = await ownEvent(tx, hostId, eventId);
    if (!doc.frozen) throw new SaveRefused("notAllowed");
    if (todayIn(doc.timeZone, now) >= date) throw new SaveRefused("datePast");
    const fresh = freshStart && (await freshCounts(tx, eventId, doc));
    tx.update(ref, {
      frozen: null,
      date,
      ...(date !== doc.date && { repliesCloseAt: FieldValue.delete() }),
      /* The date changes under Event settings: a form opened before must reload. */
      version: doc.version + 1,
      ...(doc.dataDeleted && {
        dataDeleted: false,
        dataDeletedAt: FieldValue.delete(),
      }),
      ...(fresh && {
        counts: fresh.counts,
        summary: EMPTY_SUMMARY,
        questions: doc.questions.map((q) => ({ ...q, answered: false })),
        dataVersion: doc.dataVersion + 1,
      }),
      history: [
        ...doc.history,
        { kind: "reopened", at: Timestamp.fromDate(now), by: "host" },
      ],
    });
    if (fresh) for (const reply of fresh.replies) tx.delete(reply);
  });
}

/** Every reply card to delete, and the counters once they are gone: the list alone. Reads only. */
async function freshCounts(tx: Transaction, eventId: string, doc: EventDoc) {
  const [replies, inputs] = await Promise.all([
    tx.get(db.collection(paths.replies(eventId))),
    readCountInputs(tx, eventId),
  ]);
  return {
    replies: replies.docs.map((reply) => reply.ref),
    counts: countsOf({ ...inputs, replies: [] }, doc),
  };
}

/**
 * Keeps the printable's settings on the event card, so the print page opens
 * on them. No version: the print form is the only one that writes this field.
 * Read only once the event is past, unless frozen.
 */
export async function writePrintSettings(
  hostId: string,
  eventId: string,
  print: PrintSettings,
  now: Date,
): Promise<void> {
  await db.runTransaction(async (tx) => {
    const { ref, doc } = await ownEvent(tx, hostId, eventId);
    refusePast(doc, now);
    tx.update(ref, { print });
  });
}

/** The same for a Signature printable, in a field of its own: an event that changes type keeps both. */
export async function writeConcertina(
  hostId: string,
  eventId: string,
  concertina: ConcertinaSettings,
  now: Date,
): Promise<void> {
  await db.runTransaction(async (tx) => {
    const { ref, doc } = await ownEvent(tx, hostId, eventId);
    refusePast(doc, now);
    tx.update(ref, { concertina });
  });
}
