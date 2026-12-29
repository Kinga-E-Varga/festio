import { passOpens } from "@/db/secret";
import { readEvent } from "@/db/reads/events";
import { isGone } from "@/lib/event";
import type { DashboardEvent } from "@/types/dashboard";

/**
 * The event a paper page draws, for whoever holds its pass (`paperPass`): the
 * PDF service, which has no host's session. Without a good one nothing is
 * read. Null too for a deleted event whose invitation isn't kept.
 */
export async function loadPaperEvent(
  id: string,
  pass: string | undefined,
): Promise<DashboardEvent | null> {
  if (!passOpens(pass, id, new Date())) return null;
  const event = await readEvent(id);
  return event && !isGone(event) ? event : null;
}
