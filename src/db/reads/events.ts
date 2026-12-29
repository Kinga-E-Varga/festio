import { cache } from "react";
import { connection } from "next/server";
import { db } from "@/db/admin";
import { paths } from "@/db/paths";
import { eventSchema, type EventDoc } from "@/db/schemas/event";
import { slugDocSchema, type SlugDoc } from "@/db/schemas/slug";
import { SLUG_PATTERN } from "@/lib/slug";
import { requireHostId } from "@/db/reads/session";
import { parseCard } from "@/db/reads/parse";
import { readGuestList } from "@/db/reads/guests";
import { replyCloseAt, spanBetween, spanFrom, todayIn } from "@/lib/event";
import { shownCounts } from "@/lib/guests";
import { createMemo } from "@/lib/memo";
import { PACKAGES } from "@/lib/packages";
import type { DashboardEvent } from "@/types/dashboard";

/**
 * An event card as the pages read it: plain values only, so it can go to a
 * client component, with everything that is worked out (countdown,
 * closes in) worked out against `now`.
 */
function toDashboardEvent(
  id: string,
  doc: EventDoc,
  now: Date,
): DashboardEvent {
  const today = new Date(`${todayIn(doc.timeZone, now)}T00:00`);
  return {
    id,
    title: doc.title,
    date: doc.date,
    countdown: spanBetween(today, new Date(`${doc.date}T00:00`)),
    visibility: doc.visibility,
    package: doc.package,
    templateId: doc.templateId,
    language: doc.language,
    slug: doc.slug,
    password: doc.password,
    rsvp: {
      replied: doc.counts.coming + doc.counts.notComing,
      attending: doc.counts.coming,
      declined: doc.counts.notComing,
    },
    summary: doc.summary,
    expectedGuests: doc.expectedGuests,
    ...shownCounts(doc.counts, doc.preloaded),
    preloaded: doc.preloaded,
    questions: doc.questions,
    seatingAvailable: PACKAGES[doc.package].seating,
    repliesCloseAt: doc.repliesCloseAt,
    repliesCloseIn: spanFrom(now, replyCloseAt(doc)),
    dataDeleted: doc.dataDeleted,
    closed: doc.closedAt !== null,
    history: doc.history.map(({ at, ...step }) => ({
      ...step,
      on: todayIn(doc.timeZone, at.toDate()),
    })),
    dataDeletedOn: doc.dataDeletedAt
      ? todayIn(doc.timeZone, doc.dataDeletedAt.toDate())
      : null,
    invitationKept: doc.invitationKept,
    frozen: Boolean(doc.frozen),
    freezeMessage: doc.frozen?.message,
    frozenOn: doc.frozen
      ? todayIn(doc.timeZone, doc.frozen.at.toDate())
      : undefined,
    print: doc.print,
    concertina: doc.concertina,
    version: doc.version,
    dataVersion: doc.dataVersion,
    invitationVersion: doc.invitationVersion,
  };
}

function toView(id: string, data: unknown, now: Date): DashboardEvent | null {
  const doc = parseCard(eventSchema, paths.event(id), data);
  return doc ? toDashboardEvent(id, doc, now) : null;
}

/** One event's card, read fresh, or null: for a caller that has checked who asks. */
export async function readEvent(id: string): Promise<DashboardEvent | null> {
  await connection();
  const snapshot = await db.doc(paths.event(id)).get();
  return snapshot.exists ? toView(id, snapshot.data(), new Date()) : null;
}

/** Every event of this host, in no order: for a Server Action, which has checked the host already. */
export async function eventsOfHost(hostId: string): Promise<DashboardEvent[]> {
  const now = new Date();
  const snapshot = await db
    .collection(paths.events)
    .where("hostId", "==", hostId)
    .get();
  const events = snapshot.docs.map((doc) => toView(doc.id, doc.data(), now));
  return events.filter((event) => event !== null);
}

/** Every event of the signed-in host, in no order: callers sort for their own list. */
export const loadHostEvents = cache(async (): Promise<DashboardEvent[]> => {
  await connection();
  return eventsOfHost(await requireHostId());
});

/** A guest link's card, read once per page: null for no such link, or a name that can't be one (no read). */
const slugCard = cache(async (slug: string): Promise<SlugDoc | null> => {
  await connection();
  if (!SLUG_PATTERN.test(slug)) return null;
  const card = await db.doc(paths.slug(slug)).get();
  /* No card is no such link, not a broken one: nothing to log. */
  if (!card.exists) return null;
  return parseCard(slugDocSchema, paths.slug(slug), card.data());
});

/** The event a guest link names, from its slug card alone: null for no such link or a blocked one. */
export async function eventIdBySlug(slug: string): Promise<string | null> {
  const link = await slugCard(slug);
  return link && !link.blockedUntil ? link.eventId : null;
}

/**
 * Whether a link that opens nothing is blocked because its event closed: "no longer available" rather than "not found". The old link of a
 * renamed event is blocked too, but is simply not found.
 */
export async function linkGone(slug: string): Promise<boolean> {
  const link = await slugCard(slug);
  if (!link?.blockedUntil) return false;
  const event = await db.doc(paths.event(link.eventId)).get();
  /* No card at all: a deleted account took its events, leaving the link blocked. */
  return !event.exists || event.get("closedAt") != null;
}

/**
 * Guest link → event ID, for links found and not blocked whose event was
 * shown. This server's only: the event card is always read fresh and checked
 * against the link, so an entry another server made stale is never trusted.
 */
const eventIds = createMemo<string>();

/** The event card, read fresh, if it still has this link and isn't closed. */
async function eventAtLink(
  eventId: string,
  slug: string,
): Promise<DashboardEvent | null> {
  const event = await readEvent(eventId);
  return event && event.slug === slug && !event.closed ? event : null;
}

/**
 * The event a guest link points at, or null: no such link, a blocked link
 * (its event moved off it or closed), an event that has since moved
 * to another link, or nothing left to show. The link's card is read only when
 * this server hasn't kept it, or what it kept no longer matches.
 */
export const loadEventBySlug = cache(
  async (slug: string): Promise<DashboardEvent | null> => {
    await connection();
    const kept = eventIds.get(slug);
    if (kept !== undefined) {
      const event = await eventAtLink(kept, slug);
      if (event) return event;
      eventIds.delete(slug);
    }
    const eventId = await eventIdBySlug(slug);
    if (!eventId) return null;
    const event = await eventAtLink(eventId, slug);
    if (event) eventIds.set(slug, eventId);
    return event;
  },
);

/** How many names the host pre-loaded. */
export async function guestListCount(event: DashboardEvent): Promise<number> {
  return (await readGuestList(event.id)).names.length;
}
