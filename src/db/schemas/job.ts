import { z } from "zod";
import { countSchema, momentSchema } from "@/db/schemas/common";

/**
 * `jobs/{name}` — how a scheduled job's last runs went, for the admin
 * console to show and alert on. Server only: no rule opens it.
 */
export const jobStatusSchema = z.object({
  lastRunAt: momentSchema,
  /** Missing until a run has gone through without a failure. */
  lastSuccessAt: momentSchema.optional(),
  /** Runs in a row with a failure; 0 after a clean one. */
  failedRuns: countSchema,
  /** The first failure of the last run: an event or account ID and a message, never card data. */
  lastError: z.string().optional(),
  /** Events the last run cleared. */
  deleted: countSchema,
  /** Accounts the last run finished deleting. Missing on runs before account deletion. */
  accountsDeleted: countSchema.optional(),
});

export type JobStatus = z.infer<typeof jobStatusSchema>;
