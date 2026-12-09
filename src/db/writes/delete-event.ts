import { Timestamp, type Transaction } from "firebase-admin/firestore";
import { db, storage } from "@/db/admin";
import { paths } from "@/db/paths";
import { parseCard } from "@/db/reads/parse";
import { eventSchema, type EventDoc } from "@/db/schemas/event";
import { slugDocSchema } from "@/db/schemas/slug";
import { SLUG_BLOCK_DAYS } from "@/lib/config";
import { addDays, pastOn } from "@/lib/event";
import { EMPTY_COUNTS, EMPTY_SUMMARY } from "@/lib/guests";
import { readOwnEvent } from "@/db/writes/event";
import { SaveRefused } from "@/db/writes/save";

/*
 * Deleting an event's data: the host's Delete now, and later the nightly
 * cleanup. It doesn't fit in one transaction, so it is ordered to be safe to
 * run again after a stop halfway.
 */

/** Everything under an event's card: invitation, replies, guest list, seating. */
function eventParts(eventId: string) {
  return [
    db.doc(paths.invitation(eventId)).parent,
    db.collection(paths.replies(eventId)),
    db.doc(paths.guestList(eventId)).parent,
    db.doc(paths.seating(eventId)).parent,
  ];
}

/** The event's Storage folder: every image the host uploaded. Nothing there is fine. */
export async function deleteUploads(eventId: string): Promise<void> {
  await storage.bucket().deleteFiles({ prefix: `events/${eventId}/` });
}

/** The parts and the uploads. Each goes on its own and can be run again, so all at once. */
async function deleteParts(eventId: string): Promise<void> {
  await Promise.all([
    ...eventParts(eventId).map((part) => db.recursiveDelete(part)),
    deleteUploads(eventId),
  ]);
}

/**
 * What stays of an event card once its data is gone: enough to show it among
 * the host's past events, with how many came and when it was cancelled. No
 * guest data, password, questions, other counts, summary, print settings or
 * cancel message.
 */
export function leftoverEvent(doc: EventDoc): EventDoc {
  return {
    hostId: doc.hostId,
    title: doc.title,
    kind: doc.kind,
    language: doc.language,
    date: doc.date,
    timeZone: doc.timeZone,
    slug: doc.slug,
    visibility: "hidden",
    expectedGuests: doc.expectedGuests,
    preloaded: doc.preloaded,
    package: doc.package,
    templateId: doc.templateId,
    questions: [],
    /* Plain totals, no one in them; the rest were things to act on. */
    counts: {
      ...EMPTY_COUNTS,
      coming: doc.counts.coming,
      notComing: doc.counts.notComing,
    },
    summary: EMPTY_SUMMARY,
    ...(doc.cancelled && { cancelled: { message: "", at: doc.cancelled.at } }),
    dataDeleted: true,
    version: doc.version,
    /* Its replies and list are deleted with it. */
    dataVersion: doc.dataVersion + 1,
    /* Its invitation is deleted with it too. */
    invitationVersion: doc.invitationVersion + 1,
    createdAt: doc.createdAt,
  };
}

/**
 * Blocks a deleted event's link for `SLUG_BLOCK_DAYS`, so an old printed card
 * never opens a stranger's invitation. Only this event's own link: one freed
 * and taken since is left alone. Inside the caller's transaction (reads first).
 */
export async function blockOwnLink(
  tx: Transaction,
  slug: string,
  eventId: string,
  now: Date,
): Promise<void> {
  const slugRef = db.doc(paths.slug(slug));
  const data = (await tx.get(slugRef)).data();
  const link = data && parseCard(slugDocSchema, slugRef.path, data);
  if (!link || link.eventId === eventId) {
    tx.set(slugRef, {
      eventId,
      blockedUntil: Timestamp.fromDate(addDays(now, SLUG_BLOCK_DAYS)),
    });
  }
}

/**
 * Deletes a past or cancelled event's data. The parts and uploads go first;
 * then, in one transaction, the link is blocked for a while and the card is
 * stripped to its leftover; then the parts once more, for a save that landed
 * in between. Stopped before the strip, the card is still whole, so running
 * it again finishes the job. No host check: the caller (`deleteOwnEventData`,
 * or the nightly job) has made it.
 */
export async function deleteEventData(
  eventId: string,
  now: Date,
): Promise<void> {
  const ref = db.doc(paths.event(eventId));
  const snap = await ref.get();
  if (!snap.exists) return;
  const doc = parseCard(eventSchema, ref.path, snap.data());
  if (!doc) throw new Error(`No readable event card at ${ref.path}.`);
  if (doc.dataDeleted) return;

  await deleteParts(eventId);

  await db.runTransaction(async (tx) => {
    /* Read again: the card as it is now is the one stripped. */
    const fresh = parseCard(eventSchema, ref.path, (await tx.get(ref)).data());
    if (!fresh) throw new Error(`No readable event card at ${ref.path}.`);
    await blockOwnLink(tx, fresh.slug, eventId, now);
    tx.set(ref, leftoverEvent(fresh));
  });

  /*
   * A save that landed while the parts went is still there. Every save
   * refuses a stripped card in its own transaction, so a second sweep now
   * leaves nothing behind.
   */
  await deleteParts(eventId);
}

/**
 * The host's Delete now: one of their events, past on its own clock or
 * cancelled, and not already a leftover.
 */
export async function deleteOwnEventData(
  hostId: string,
  eventId: string,
  now: Date,
): Promise<void> {
  const doc = await readOwnEvent(hostId, eventId);
  if (!(pastOn(doc, now) || doc.cancelled)) throw new SaveRefused("notAllowed");
  await deleteEventData(eventId, now);
}
