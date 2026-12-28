import {
  FieldValue,
  Timestamp,
  type Transaction,
} from "firebase-admin/firestore";
import { db, storage } from "@/db/admin";
import { paths } from "@/db/paths";
import { parseCard, parseSnap } from "@/db/reads/parse";
import { eventSchema, type EventDoc } from "@/db/schemas/event";
import { invitationSchema } from "@/db/schemas/invitation";
import { slugDocSchema } from "@/db/schemas/slug";
import { deleteUnusedPhotos } from "@/db/writes/photos";
import { SLUG_BLOCK_DAYS } from "@/lib/config";
import { addDays, pastOn } from "@/lib/event";
import { EMPTY_COUNTS, EMPTY_SUMMARY } from "@/lib/guests";
import { readOwnEvent } from "@/db/writes/event";
import { SaveRefused } from "@/db/writes/save";

/*
 * Two steps, each ordered to be safe to run again after a stop halfway.
 * Deleting the guest data (the host's Delete guest data, or the nightly job)
 * touches nothing else. Closing (the nightly job only, the retention window
 * after the event) strips the card to the keepsake and blocks its link.
 */

/**
 * The guest data under an event's card: replies, guest list, seating. The
 * invitation and its photos stay, the host's keepsake, until `deleteOwnEvent`.
 */
function guestParts(eventId: string) {
  return [
    db.collection(paths.replies(eventId)),
    db.doc(paths.guestList(eventId)).parent,
    db.doc(paths.seating(eventId)).parent,
  ];
}

/** The event's Storage folder: every image the host uploaded. Nothing there is fine. */
export async function deleteUploads(eventId: string): Promise<void> {
  await storage.bucket().deleteFiles({ prefix: `events/${eventId}/` });
}

/** The guest parts. Each goes on its own and can be run again, so all at once. */
async function deleteParts(eventId: string): Promise<void> {
  await Promise.all(
    guestParts(eventId).map((part) => db.recursiveDelete(part)),
  );
}

/** An event card, read plainly; missing is null, unreadable an error. */
async function readCard(eventId: string): Promise<EventDoc | null> {
  const ref = db.doc(paths.event(eventId));
  const snap = await ref.get();
  if (!snap.exists) return null;
  const doc = parseCard(eventSchema, ref.path, snap.data());
  if (!doc) throw new Error(`No readable event card at ${ref.path}.`);
  return doc;
}

/**
 * What stays of an event card once it closes: enough to show it among the
 * host's past events, with its history (the totals that came), and what the
 * kept invitation is drawn and printed with (template, questions, print
 * settings). No password, counts, summary or freeze: a frozen event never
 * closes (Delete event closes one only on its way out). A kept invitation is one the host saved.
 */
export function leftoverEvent(
  doc: EventDoc,
  now: Date,
  invitationKept: boolean,
): EventDoc {
  return {
    hostId: doc.hostId,
    title: doc.title,
    language: doc.language,
    date: doc.date,
    timeZone: doc.timeZone,
    slug: doc.slug,
    visibility: "hidden",
    expectedGuests: doc.expectedGuests,
    preloaded: doc.preloaded,
    package: doc.package,
    templateId: doc.templateId,
    questions: doc.questions,
    ...(doc.print && { print: doc.print }),
    ...(doc.concertina && { concertina: doc.concertina }),
    counts: EMPTY_COUNTS,
    summary: EMPTY_SUMMARY,
    frozen: null,
    dataDeleted: true,
    ...(doc.dataDeletedAt && { dataDeletedAt: doc.dataDeletedAt }),
    closedAt: Timestamp.fromDate(now),
    invitationKept,
    history: doc.history,
    version: doc.version,
    dataVersion: doc.dataVersion,
    invitationVersion: doc.invitationVersion,
    createdAt: doc.createdAt,
  };
}

/**
 * Once the event takes no saves, the photos its kept invitation doesn't show
 * go at once: ones the host replaced or removed, the other type's it kept
 * (with that card), or an upload that raced the close; with no invitation kept, every one. An unreadable card keeps them.
 */
async function deleteStrayPhotos(eventId: string, now: Date): Promise<void> {
  const snap = await db.doc(paths.invitation(eventId)).get();
  if (!snap.exists) return deleteUploads(eventId);
  const card = parseSnap(invitationSchema, snap);
  if (!card) return;
  /* The other type it kept goes too: only what the invitation shows stays. */
  if (card.kept) {
    await snap.ref.update({ kept: FieldValue.delete() });
  }
  await deleteUnusedPhotos(eventId, { ...card, kept: undefined }, now, 0);
}

/**
 * Blocks a closed event's link for `SLUG_BLOCK_DAYS`, so an old printed card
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
 * Deletes an event's guest data and nothing else: the parts first; then, in
 * one transaction, the card marks it deleted, its counts zeroed and the
 * coming / not coming totals kept on its history; then the parts once more,
 * for a reply that landed in between (replies and guest list saves refuse a
 * card whose data is deleted). Stopped before the card is written, it is
 * still whole, so running it again finishes the job. No host check: the
 * caller (`deleteOwnEventData`, or closing) has made it. The nightly job's
 * `stillDue` is asked again on the card as it is before anything goes and
 * in the transaction: a host's change since its query (a reopen) stops it.
 * True when it deleted.
 */
export async function deleteGuestData(
  eventId: string,
  now: Date,
  by: "host" | "festio",
  stillDue: (doc: EventDoc) => boolean = () => true,
): Promise<boolean> {
  const doc = await readCard(eventId);
  if (!doc || doc.dataDeleted || !stillDue(doc)) return false;

  await deleteParts(eventId);

  const marked = await db.runTransaction(async (tx) => {
    /* Read again: the card as it is now is the one marked. */
    const ref = db.doc(paths.event(eventId));
    const fresh = parseCard(eventSchema, ref.path, (await tx.get(ref)).data());
    if (!fresh) throw new Error(`No readable event card at ${ref.path}.`);
    if (fresh.dataDeleted || !stillDue(fresh)) return false;
    const at = Timestamp.fromDate(now);
    tx.update(ref, {
      dataDeleted: true,
      dataDeletedAt: at,
      counts: EMPTY_COUNTS,
      summary: EMPTY_SUMMARY,
      /* Its replies and list are deleted. */
      dataVersion: fresh.dataVersion + 1,
      history: [
        ...fresh.history,
        {
          kind: "dataDeleted",
          at,
          by,
          coming: fresh.counts.coming,
          notComing: fresh.counts.notComing,
        },
      ],
    });
    return true;
  });

  if (marked) await deleteParts(eventId);
  return marked;
}

/**
 * Closes an event, the retention window after it: its guest data first if
 * it is still there; then, in one transaction, the link is blocked for a
 * while and the card stripped to the keepsake; then the photos the kept
 * invitation doesn't show. No host check: the caller (the nightly job,
 * `deleteWholeEvent`) has made it; `stillDue` as for `deleteGuestData`.
 * True when it closed.
 */
export async function closeEvent(
  eventId: string,
  now: Date,
  by: "host" | "festio" = "festio",
  stillDue: (doc: EventDoc) => boolean = () => true,
): Promise<boolean> {
  const doc = await readCard(eventId);
  if (!doc || doc.closedAt || !stillDue(doc)) return false;
  await deleteGuestData(eventId, now, by, stillDue);

  const closed = await db.runTransaction(async (tx) => {
    const ref = db.doc(paths.event(eventId));
    const fresh = parseCard(eventSchema, ref.path, (await tx.get(ref)).data());
    if (!fresh) throw new Error(`No readable event card at ${ref.path}.`);
    if (fresh.closedAt || !stillDue(fresh)) return false;
    const invitation = await tx.get(db.doc(paths.invitation(eventId)));
    await blockOwnLink(tx, fresh.slug, eventId, now);
    tx.set(ref, leftoverEvent(fresh, now, invitation.exists));
    return true;
  });

  if (closed) await deleteStrayPhotos(eventId, now);
  return closed;
}

/**
 * The host's Delete guest data: one of their events whose day has passed on
 * its own clock, or a frozen one at any time, its guest data still there.
 */
export async function deleteOwnEventData(
  hostId: string,
  eventId: string,
  now: Date,
): Promise<void> {
  const doc = await readOwnEvent(hostId, eventId);
  if (doc.dataDeleted || !(doc.frozen || pastOn(doc, now))) {
    throw new SaveRefused("notAllowed");
  }
  await deleteGuestData(eventId, now, "host");
}

/**
 * All under an event's card, then the card itself, counted for its template
 * in the same transaction: stopped halfway and run again, it counts once.
 */
async function deleteCard(eventId: string): Promise<void> {
  const ref = db.doc(paths.event(eventId));
  const under = await ref.listCollections();
  await Promise.all(under.map((part) => db.recursiveDelete(part)));
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return;
    /* Read plainly, as a card that fails its schema goes too. */
    const templateId: unknown = snap.get("templateId");
    if (
      typeof templateId === "string" &&
      templateId &&
      !templateId.includes("/")
    ) {
      tx.set(
        db.doc(paths.templateCount(templateId)),
        { deleted: FieldValue.increment(1) },
        { merge: true },
      );
    }
    tx.delete(ref);
  });
}

/**
 * Everything of one event, card last: closed first while the card is whole
 * (its guest data deleted, its link blocked), then its photos, all under the card and
 * the card (`deleteCard`), and the photos once more for an upload that landed in between. Safe to
 * run again. No host check: the caller (`deleteOwnEvent`, the account's
 * deletion) has made it. A card that can't be read is the caller's to judge.
 */
export async function deleteWholeEvent(
  eventId: string,
  doc: EventDoc | null,
  now: Date,
): Promise<void> {
  if (doc && !doc.closedAt) await closeEvent(eventId, now, "host");
  await deleteUploads(eventId);
  await deleteCard(eventId);
  await deleteUploads(eventId);
}

/**
 * The host's Delete event: one of theirs, past on its own clock, frozen,
 * or its guest data already deleted. Everything goes; the link stays blocked
 * for `SLUG_BLOCK_DAYS`.
 */
export async function deleteOwnEvent(
  hostId: string,
  eventId: string,
  now: Date,
): Promise<void> {
  const doc = parseSnap(eventSchema, await db.doc(paths.event(eventId)).get());
  if (!doc || doc.hostId !== hostId) throw new SaveRefused("notFound");
  if (!(doc.dataDeleted || pastOn(doc, now) || doc.frozen)) {
    throw new SaveRefused("notAllowed");
  }
  await deleteWholeEvent(eventId, doc, now);
}
