import { z } from "zod";
import { languageSchema, momentSchema } from "@/db/schemas/common";
import { HOST_NAME_MAX } from "@/db/limits";

/**
 * `users/{uid}` — what Festio needs on top of the Auth login. No list of
 * events: each event card names its host.
 */
export const userSchema = z.object({
  name: z.string().trim().min(1).max(HOST_NAME_MAX),
  /** The app language the host last chose. */
  language: languageSchema,
  joinedAt: momentSchema,
  /** When the host last looked at the latest replies; missing = never. */
  lastVisit: momentSchema.optional(),
  /**
   * Set once Firebase says the email is confirmed (a Google sign-up: at once).
   * Only the dashboard's banner reads it; leaving Hidden asks Firebase itself.
   */
  emailVerified: z.literal(true).optional(),
  /**
   * The host asked to delete the account at this moment. The card goes last,
   * so while it is here the deletion isn't finished.
   */
  deletingAt: momentSchema.optional(),
  /**
   * When the account's free event was made; it counts for the free period
   * that moment falls in (`FREE_EVENT_RESET` on `FREE_EVENT_ZONE`). Missing = never used.
   */
  freeEventAt: momentSchema.optional(),
  /** Proof of the DPA; a new version can be asked for again. */
  terms: z.object({ version: z.string().min(1), acceptedAt: momentSchema }),
});
