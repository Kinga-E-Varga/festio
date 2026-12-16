import { db } from "@/db/admin";
import { paths } from "@/db/paths";
import { parseSnap } from "@/db/reads/parse";
import { loadHostId } from "@/db/reads/session";
import { eventSchema } from "@/db/schemas/event";

/**
 * Who may see an event's photos: anyone while it is open at its link
 * (`public`); once it has closed, its signed-in host alone (`private`, never
 * a shared cache's). Null for anyone else, or no readable card.
 */
export async function photoAudience(
  eventId: string,
): Promise<"public" | "private" | null> {
  /* Names Firestore refuses as a document id: no event's. */
  if (/^(\.{1,2}|__.*__)$/.test(eventId)) return null;
  const doc = parseSnap(eventSchema, await db.doc(paths.event(eventId)).get());
  if (!doc) return null;
  if (!doc.closedAt) return "public";
  return (await loadHostId()) === doc.hostId ? "private" : null;
}
