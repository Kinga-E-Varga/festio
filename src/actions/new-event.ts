"use server";

import { z } from "zod";
import { newEventSchema, type NewEvent } from "@/db/schemas/new-event";
import type { SaveError } from "@/db/writes/save";
import { writeNewEvent } from "@/db/writes/new-event";
import { syncEmailVerified } from "@/db/writes/user";
import { hostSave } from "@/actions/host-save";
import { loadTemplate } from "@/templates";
import type { ActionResult } from "@/types/actions";

/** The id is checked as a UUID by the write; here only its type. */
const createSchema = z.object({ input: newEventSchema, eventId: z.string() });

/**
 * Makes the event of a finished draft, at Checkout, under the draft's id:
 * sent again after a lost answer, it finds the event it made. No page is
 * read again: the browser goes on to upload the photos and save the
 * invitation.
 */
export async function createEvent(
  input: NewEvent,
  eventId: string,
): Promise<ActionResult<{ eventId: string }, SaveError>> {
  return hostSave(
    createSchema,
    { input, eventId },
    async (hostId, data) => {
      const loaded = await loadTemplate(data.input.templateId);
      return writeNewEvent(
        hostId,
        data.eventId,
        data.input,
        loaded?.template.package ?? null,
        () => syncEmailVerified(hostId),
      );
    },
    { refresh: false },
  );
}
