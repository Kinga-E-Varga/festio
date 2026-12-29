import { passOpens } from "@/db/secret";
import { readEvent } from "@/db/reads/events";
import type { DashboardEvent } from "@/types/dashboard";

/**
 * The event a paper page draws, for whoever holds its pass (`paperPass`): the
 * PDF service, which has no host's session. Without a good one nothing is
 * read.
 */
export async function loadPaperEvent(
  id: string,
  pass: string | undefined,
): Promise<DashboardEvent | null> {
  if (!passOpens(pass, id, new Date())) return null;
  return readEvent(id);
}
