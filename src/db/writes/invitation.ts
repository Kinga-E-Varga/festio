import { db } from "@/db/admin";
import { paths } from "@/db/paths";
import { parseSnap } from "@/db/reads/parse";
import type {
  EventDoc,
  QuestionInput,
  StoredQuestion,
} from "@/db/schemas/event";
import { invitationSchema, type InvitationDoc } from "@/db/schemas/invitation";
import { ownEvent } from "@/db/writes/event";
import { deleteUnusedPhotos } from "@/db/writes/photos";
import { expectVersion, SaveRefused } from "@/db/writes/save";
import { refusePast } from "@/db/writes/event";
import { PHOTO_CLEANUP_WAIT_SECONDS } from "@/lib/config";
import { giveUpAfter } from "@/lib/give-up";
import { localPhotosOf, photoFolder, photoPathsOf } from "@/lib/photos";
import { mergeQuestions } from "@/lib/questions";

/**
 * Saves an invitation editor's card whole: checked against the version the
 * editor started from (a card not written yet is 0), then the next one.
 * `fit` shapes the card to the event's template as read in this transaction
 * (it throws to refuse), so a template changed meanwhile is never missed.
 * The event card's `invitationVersion` follows the new version.
 *
 * An editor (simple or modular) sends its reply questions too: merged with the stored
 * ones (`mergeQuestions`, so one answered meanwhile is kept) onto the event
 * card in the same update. Its `version` stays: the questions are the
 * invitation's, not Event settings'. Returns the questions as saved, and
 * the ones kept against the host's change.
 */
export async function writeInvitation(
  hostId: string,
  eventId: string,
  fit: (event: EventDoc) => Promise<InvitationDoc>,
  questions?: QuestionInput[],
  now: Date = new Date(),
): Promise<{ version: number; questions: StoredQuestion[]; kept: string[] }> {
  const { card, ...saved } = await db.runTransaction(async (tx) => {
    const ref = db.doc(paths.invitation(eventId));
    const [{ doc: event }, snap] = await Promise.all([
      ownEvent(tx, hostId, eventId),
      tx.get(ref),
    ]);
    refusePast(event, now);
    const input = await fit(event);
    refuseForeignPhotos(eventId, input);
    const stored = parseSnap(invitationSchema, snap);
    expectVersion(stored, input.version);

    const version = (stored?.version ?? 0) + 1;
    const merged = questions
      ? mergeQuestions(event.questions, questions)
      : { questions: event.questions, kept: [] };
    tx.set(ref, { ...input, version });
    /* The guest page caches the invitation under this, so it never shows an older one. */
    tx.update(db.doc(paths.event(eventId)), {
      invitationVersion: version,
      ...(questions && { questions: merged.questions }),
    });
    return { version, card: input, ...merged };
  });
  /*
   * The save stands whatever happens here, and never waits long: a file left
   * behind goes at the next save, or when the guest data is deleted.
   */
  const cleanup = await giveUpAfter(
    deleteUnusedPhotos(eventId, card, now),
    PHOTO_CLEANUP_WAIT_SECONDS * 1000,
  ).catch((error) => console.error("Unused photos weren't deleted", error));
  if (cleanup === "gaveUp") {
    console.warn("The photo clean-up is slow: the save answered without it");
  }
  return saved;
}

/** A card may point only at this event's stored photos, never at an unsaved one. */
function refuseForeignPhotos(eventId: string, card: InvitationDoc): void {
  const folder = photoFolder(eventId);
  if (
    localPhotosOf(card.values).length > 0 ||
    photoPathsOf(card.values).some((path) => !path.startsWith(folder))
  ) {
    throw new SaveRefused("invalid");
  }
}
