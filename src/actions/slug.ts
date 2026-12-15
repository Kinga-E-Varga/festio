"use server";

import { db } from "@/db/admin";
import { paths } from "@/db/paths";
import { z } from "zod";
import { slugSchema } from "@/db/schemas/event";
import type { SaveError } from "@/db/writes/save";
import { readOwnEvent } from "@/db/writes/event";
import { readSlug, slugFree } from "@/db/writes/slugs";
import { hostSave } from "@/actions/host-save";
import { isReservedSlug, slugSuggestions } from "@/lib/slug";
import type { ActionResult } from "@/types/actions";

/** How many free links to offer instead of a taken one. */
const OFFERED = 3;

/**
 * Whether a link is free for this event, and when it isn't, a few free ones
 * to pick instead. Only a hint for the form: the save claims the link for real.
 * `eventId` null is an event not made yet: no own link to ignore, and the
 * suggestions' year is `year` (the typed date's), else this year.
 */
export async function checkSlug(
  eventId: string | null,
  slug: string,
  year?: string,
): Promise<ActionResult<{ free: boolean; suggestions: string[] }, SaveError>> {
  return hostSave(
    z.string(),
    slug,
    async (hostId, typed) => {
      const event = eventId ? await readOwnEvent(hostId, eventId) : null;
      const parsed = slugSchema.safeParse(typed);
      if (!parsed.success || isReservedSlug(parsed.data)) {
        return { free: false, suggestions: [] };
      }

      /* "" never matches a real event, so any link on a card counts as taken. */
      const claim = { eventId: eventId ?? "", hostId, now: new Date() };
      const read = (path: string) => db.doc(path).get();
      const found = await readSlug(read, parsed.data);
      if (found && slugFree(found.card, found.hostId, claim)) {
        return { free: true, suggestions: [] };
      }

      /* Plenty of candidates, read at once, so a few free ones are left over. */
      const candidates = slugSuggestions(
        parsed.data,
        event?.date.slice(0, 4) ?? year ?? String(new Date().getFullYear()),
        9,
      );
      const snaps = candidates.length
        ? await db.getAll(...candidates.map((name) => db.doc(paths.slug(name))))
        : [];
      const suggestions: string[] = [];
      for (const [index, snap] of snaps.entries()) {
        if (suggestions.length === OFFERED) break;
        /* One with a card is read again with its event's host; few ever have one. */
        const other = snap.exists
          ? await readSlug(read, candidates[index])
          : { card: null, hostId: null };
        if (other && slugFree(other.card, other.hostId, claim)) {
          suggestions.push(candidates[index]);
        }
      }
      return { free: false, suggestions };
    },
    /*
     * An event's own link: a lookup, not one of their saves. A new event's
     * (/create's details step, any signed-in account) counts as a save, so
     * it can't be asked without end; typing's debounce keeps it far below.
     */
    { refresh: false, limit: eventId ? false : "save" },
  );
}
