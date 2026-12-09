import {
  Timestamp,
  type QueryDocumentSnapshot,
} from "firebase-admin/firestore";
import { auth, db } from "@/db/admin";
import { paths } from "@/db/paths";
import { parseCard } from "@/db/reads/parse";
import { eventSchema } from "@/db/schemas/event";
import { pastOn } from "@/lib/event";
import {
  blockOwnLink,
  deleteEventData,
  deleteUploads,
} from "@/db/writes/delete-event";
import { SaveRefused } from "@/db/writes/save";

/*
 * A host deleting their own account. It doesn't fit in one transaction, so it
 * is ordered to be finished by a retry: sessions first, then the events, then
 * the login, and the `users` card last. The card carries `deletingAt`, so
 * while it exists the deletion is unfinished and the nightly job always finds
 * a stopped one.
 */

/** Whether an Auth call failed only because the login is already gone. */
function loginMissing(error: unknown): boolean {
  return (error as { code?: string }).code === "auth/user-not-found";
}

/** Every event card of the host, readable or not. */
function hostEvents(hostId: string) {
  return db.collection(paths.events).where("hostId", "==", hostId).get();
}

/**
 * The host's Delete account: refused while an event is neither past nor
 * cancelled, before anything is written. Then the card is marked and the
 * deletion run; a failure after the mark is thrown as it is.
 */
export async function deleteOwnAccount(
  hostId: string,
  now: Date,
): Promise<void> {
  const events = await hostEvents(hostId);
  for (const snap of events.docs) {
    /* A card that fails its schema can't be judged; deletion removes it. */
    const doc = parseCard(eventSchema, snap.ref.path, snap.data());
    if (doc && !doc.dataDeleted && !doc.cancelled && !pastOn(doc, now)) {
      throw new SaveRefused("activeEvents");
    }
  }
  await db
    .doc(paths.user(hostId))
    .update({ deletingAt: Timestamp.fromDate(now) });
  await finishOrUnfinished(hostId, now);
}

/**
 * A sign-in to an account marked for deletion finishes it instead of opening
 * a session, so a half-deleted account never saves anything again (a new
 * event included). The host asked already: no active-events check. True when
 * the account was marked; a stop halfway throws `DeletionUnfinished`.
 */
export async function finishIfMarked(uid: string, now: Date): Promise<boolean> {
  const card = await db.doc(paths.user(uid)).get();
  if (card.get("deletingAt") === undefined) return false;
  await finishOrUnfinished(uid, now);
  return true;
}

/** Runs the deletion of a marked account; a stop halfway becomes `DeletionUnfinished`. */
async function finishOrUnfinished(uid: string, now: Date): Promise<void> {
  try {
    await finishAccountDeletion(uid, now);
  } catch (error) {
    throw new DeletionUnfinished(error);
  }
}

/** The deletion stopped after the card was marked: the nightly job, or a new sign-in, finishes it. */
export class DeletionUnfinished extends Error {
  constructor(cause: unknown) {
    super("Account deletion stopped halfway", { cause });
    this.name = "DeletionUnfinished";
  }
}

/**
 * An event card that fails its schema skips `deleteEventData`, so its link is
 * blocked from the raw card: the year's block holds for it too, and the name
 * isn't left taken by a card pointing at nothing. No slug, nothing to block.
 */
async function blockUnreadableLink(
  snap: QueryDocumentSnapshot,
  now: Date,
): Promise<void> {
  const slug: unknown = snap.get("slug");
  if (typeof slug !== "string" || slug === "") return;
  await db.runTransaction((tx) => blockOwnLink(tx, slug, snap.id, now));
}

/**
 * Does the deletion, no checks. Safe to run again at any point: each step
 * copes with having run already.
 */
export async function finishAccountDeletion(
  uid: string,
  now: Date,
): Promise<void> {
  /* Every session ends first, so a copied cookie stops working at once. */
  try {
    await auth.revokeRefreshTokens(uid);
  } catch (error) {
    if (!loginMissing(error)) throw error;
  }

  /*
   * One event at a time: its data (which blocks its link), then the uploads,
   * then the card. The uploads go before the card: once it is gone nothing
   * points at the folder, so a failed delete there could never be found again.
   * A second sweep catches an upload that landed in between.
   */
  const events = await hostEvents(uid);
  for (const snap of events.docs) {
    const doc = parseCard(eventSchema, snap.ref.path, snap.data());
    if (doc && !doc.dataDeleted) await deleteEventData(snap.id, now);
    if (!doc) await blockUnreadableLink(snap, now);
    await deleteUploads(snap.id);
    await db.recursiveDelete(snap.ref);
    await deleteUploads(snap.id);
  }

  try {
    await auth.deleteUser(uid);
  } catch (error) {
    if (!loginMissing(error)) throw error;
  }

  await db.doc(paths.user(uid)).delete();
}

/** The accounts whose deletion was asked for by `now`, finished or not: their IDs. */
export async function markedAccounts(now: Date): Promise<string[]> {
  const snap = await db
    .collection(paths.users)
    .where("deletingAt", "<=", Timestamp.fromDate(now))
    .select()
    .get();
  return snap.docs.map((doc) => doc.id);
}
