import type { z } from "zod";
import { eventFieldsSchema } from "@/db/schemas/event";

/** What Checkout sends to make an event: the draft's details and its template. */
export const newEventSchema = eventFieldsSchema
  .pick({
    title: true,
    language: true,
    date: true,
    timeZone: true,
    slug: true,
    expectedGuests: true,
    templateId: true,
  })
  .required({ templateId: true });

export type NewEvent = z.infer<typeof newEventSchema>;
