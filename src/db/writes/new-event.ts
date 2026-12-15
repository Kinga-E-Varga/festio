import { Timestamp } from "firebase-admin/firestore";
import { db } from "@/db/admin";
import { paths } from "@/db/paths";
import { parseSnap } from "@/db/reads/parse";
import { eventSchema } from "@/db/schemas/event";
import { newEventSchema, type NewEvent } from "@/db/schemas/new-event";
import { userSchema } from "@/db/schemas/user";
import { SaveRefused } from "@/db/writes/save";
import { prepareClaim } from "@/db/writes/slugs";
import { dateAllowed } from "@/lib/draft";
import { FREE_EVENT_ZONE } from "@/lib/config";
import { freeEventUsed } from "@/lib/free-event";
import { EMPTY_COUNTS, EMPTY_SUMMARY } from "@/lib/guests";
import { isUuid } from "@/lib/id";
import { isReservedSlug } from "@/lib/slug";
import type { PackageId } from "@/types/dashboard";

/**
 * Makes the event of a finished draft: its card, its link and the account's
 * free-event mark, in one transaction, so a refused link never spends the
 * free event and two at once can't both get it. Only free templates until
 * payments exist. The email is asked of Firebase before anything is read; the
 * template's package comes from the caller (null: no such template), as this
 * runs without Next. The id is the draft's, picked in the browser: a second
 * try after a lost answer finds its own event and changes nothing.
 */
export async function writeNewEvent(
  hostId: string,
  eventId: string,
  rawInput: NewEvent,
  templatePackage: PackageId | null,
  emailConfirmed: () => Promise<boolean>,
  now = new Date(),
): Promise<{ eventId: string }> {
  if (!(await emailConfirmed())) throw new SaveRefused("unverified");
  if (!isUuid(eventId)) throw new SaveRefused("invalid");
  const parsed = newEventSchema.safeParse(rawInput);
  if (!parsed.success) throw new SaveRefused("invalid");
  const input = parsed.data;
  if (!templatePackage) throw new SaveRefused("invalid");
  if (templatePackage !== "free") throw new SaveRefused("paymentsSoon");
  if (!dateAllowed(input.date, input.timeZone, now)) {
    throw new SaveRefused("datePast");
  }
  if (isReservedSlug(input.slug)) throw new SaveRefused("invalid");

  return db.runTransaction(async (tx) => {
    const eventRef = db.doc(paths.event(eventId));
    const existing = await tx.get(eventRef);
    if (existing.exists) {
      if (existing.get("hostId") !== hostId) throw new SaveRefused("notFound");
      return { eventId };
    }
    const userRef = db.doc(paths.user(hostId));
    const user = parseSnap(userSchema, await tx.get(userRef));
    /* Being deleted: its events are being listed and removed, a new one would outlive it. */
    if (!user || user.deletingAt) throw new SaveRefused("notFound");
    if (freeEventUsed(user.freeEventAt?.toDate(), now, FREE_EVENT_ZONE)) {
      throw new SaveRefused("freeUsed");
    }
    const claim = await prepareClaim(tx, input.slug, { eventId, hostId, now });
    if (!claim) throw new SaveRefused("slugTaken");

    const card = eventSchema.parse({
      ...input,
      hostId,
      visibility: "hidden",
      preloaded: false,
      package: "free",
      questions: [],
      counts: EMPTY_COUNTS,
      summary: EMPTY_SUMMARY,
      dataDeleted: false,
      version: 0,
      dataVersion: 0,
      invitationVersion: 0,
      createdAt: Timestamp.fromDate(now),
    });
    tx.set(eventRef, card);
    claim();
    tx.update(userRef, { freeEventAt: Timestamp.fromDate(now) });
    return { eventId };
  });
}
