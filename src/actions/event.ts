"use server";

import { z } from "zod";
import { CANCEL_MESSAGE_MAX } from "@/db/limits";
import { freshSignIn } from "@/db/reads/session";
import {
  eventSettingsSchema,
  printSettingsSchema,
  type EventSettings,
} from "@/db/schemas/event";
import { deleteOwnEventData } from "@/db/writes/delete-event";
import {
  writeCancel,
  writeEventSettings,
  writePrintSettings,
  writeReopen,
} from "@/db/writes/event";
import { syncEmailVerified } from "@/db/writes/user";
import { SaveRefused, type SaveError } from "@/db/writes/save";
import { hostSave } from "@/actions/host-save";
import type { ActionResult } from "@/types/actions";
import type { PrintSettings } from "@/types/print";

/** The browser's fresh sign-in, proof it's the host before a step that can't be undone. */
const idTokenSchema = z.string().min(1);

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
    (hostId, data) => writePrintSettings(hostId, eventId, data),
    { refresh: false },
  );
}

/**
 * Cancels an event that hasn't happened yet: its invitation shows the
 * host's message instead. The host signed in again just now to confirm it.
 */
export async function cancelEvent(
  eventId: string,
  input: { message: string; idToken: string },
): Promise<ActionResult<undefined, SaveError>> {
  const schema = z.object({
    message: z.string().trim().min(1).max(CANCEL_MESSAGE_MAX),
    idToken: idTokenSchema,
  });
  return hostSave(schema, input, async (hostId, { idToken, message }) => {
    if (!(await freshSignIn(idToken))) throw new SaveRefused("wrongPassword");
    await writeCancel(hostId, eventId, message, new Date());
  });
}

/** Takes a cancel back while the event's data is still kept and its day hasn't passed. */
export async function reopenEvent(
  eventId: string,
): Promise<ActionResult<undefined, SaveError>> {
  return hostSave(z.undefined(), undefined, (hostId) =>
    writeReopen(hostId, eventId, new Date()),
  );
}

/**
 * Deletes a past or cancelled event's data now, instead of waiting for
 * the nightly cleanup. Only a leftover of the card stays. The host signed in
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
