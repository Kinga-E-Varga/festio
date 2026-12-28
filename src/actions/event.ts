"use server";

import { z } from "zod";
import { FREEZE_MESSAGE_MAX } from "@/db/limits";
import { freshSignIn } from "@/db/reads/session";
import { dateSchema } from "@/db/schemas/common";
import {
  eventSettingsSchema,
  concertinaSchema,
  printSettingsSchema,
  type EventSettings,
} from "@/db/schemas/event";
import { deleteOwnEventData, deleteOwnEvent } from "@/db/writes/delete-event";
import {
  writeFreeze,
  writeFreezeMessage,
  writeEventSettings,
  writeConcertina,
  writePrintSettings,
  writeReopen,
} from "@/db/writes/event";
import { syncEmailVerified } from "@/db/writes/user";
import { SaveRefused, type SaveError } from "@/db/writes/save";
import { hostSave } from "@/actions/host-save";
import type { ActionResult } from "@/types/actions";
import type { ConcertinaSettings, PrintSettings } from "@/types/print";

/** The browser's fresh sign-in, proof it's the host before a step that can't be undone. */
const idTokenSchema = z.string().min(1);

/** A frozen event's note to guests, as the Freeze form takes it. */
const freezeMessageSchema = z.string().trim().min(1).max(FREEZE_MESSAGE_MAX);

/**
 * Saves Event settings; on success, the card's new version, and the page is
 * read again. The save asks Firebase about the email only when it is
 * leaving Hidden.
 */
export async function saveEventSettings(
  eventId: string,
  input: EventSettings,
): Promise<ActionResult<{ version: number }, SaveError>> {
  return hostSave(eventSettingsSchema, input, (hostId, data) =>
    writeEventSettings(hostId, eventId, data, new Date(), () =>
      syncEmailVerified(hostId),
    ),
  );
}

/** Keeps the printable's settings when the host exports it. The print editor holds its own state, so no refresh. */
export async function savePrintSettings(
  eventId: string,
  print: PrintSettings,
): Promise<ActionResult<undefined, SaveError>> {
  return hostSave(
    printSettingsSchema,
    print,
    (hostId, data) => writePrintSettings(hostId, eventId, data, new Date()),
    { refresh: false },
  );
}

/** The same for a Signature printable. */
export async function saveConcertina(
  eventId: string,
  concertina: ConcertinaSettings,
): Promise<ActionResult<undefined, SaveError>> {
  return hostSave(
    concertinaSchema,
    concertina,
    (hostId, data) => writeConcertina(hostId, eventId, data, new Date()),
    { refresh: false },
  );
}

/**
 * Freezes an event before its day: its invitation shows the
 * host's message instead. The host signed in again just now to confirm it.
 */
export async function freezeEvent(
  eventId: string,
  input: { message: string; idToken: string },
): Promise<ActionResult<undefined, SaveError>> {
  const schema = z.object({
    message: freezeMessageSchema,
    idToken: idTokenSchema,
  });
  return hostSave(schema, input, async (hostId, { idToken, message }) => {
    if (!(await freshSignIn(idToken))) throw new SaveRefused("wrongPassword");
    await writeFreeze(hostId, eventId, message, new Date());
  });
}

/** Changes a frozen event's note to guests. No password: nothing is lost. */
export async function saveFreezeMessage(
  eventId: string,
  input: { message: string },
): Promise<ActionResult<undefined, SaveError>> {
  return hostSave(
    z.object({ message: freezeMessageSchema }),
    input,
    (hostId, { message }) => writeFreezeMessage(hostId, eventId, message),
  );
}

/**
 * Takes a freeze back, on a date still to come. `freshStart`: the replies
 * sent before the freeze go, the guest list and seating stay; that can't be
 * undone, so the host signed in again just now to confirm it.
 */
export async function reopenEvent(
  eventId: string,
  input: { date: string; freshStart: boolean; idToken?: string },
): Promise<ActionResult<undefined, SaveError>> {
  const schema = z
    .object({
      date: dateSchema,
      freshStart: z.boolean(),
      idToken: idTokenSchema.optional(),
    })
    .refine((data) => !data.freshStart || data.idToken);
  return hostSave(schema, input, async (hostId, { idToken, ...data }) => {
    if (data.freshStart && !(idToken && (await freshSignIn(idToken)))) {
      throw new SaveRefused("wrongPassword");
    }
    await writeReopen(hostId, eventId, new Date(), data);
  });
}

/**
 * Deletes a past or frozen event's guest data now, instead of waiting for the nightly cleanup. The event and its invitation stay. The host signed in
 * again just now to confirm it.
 */
export async function deleteEventNow(
  eventId: string,
  input: { idToken: string },
): Promise<ActionResult<undefined, SaveError>> {
  return hostSave(
    z.object({ idToken: idTokenSchema }),
    input,
    async (hostId, { idToken }) => {
      if (!(await freshSignIn(idToken))) {
        throw new SaveRefused("wrongPassword");
      }
      await deleteOwnEventData(hostId, eventId, new Date());
    },
    { refresh: false },
  );
}

/**
 * Deletes a past or frozen event whole: everything of it, for good. The
 * host signed in again just now to confirm it.
 */
export async function deleteEventWhole(
  eventId: string,
  input: { idToken: string },
): Promise<ActionResult<undefined, SaveError>> {
  return hostSave(
    z.object({ idToken: idTokenSchema }),
    input,
    async (hostId, { idToken }) => {
      if (!(await freshSignIn(idToken))) {
        throw new SaveRefused("wrongPassword");
      }
      await deleteOwnEvent(hostId, eventId, new Date());
    },
    { refresh: false },
  );
}
