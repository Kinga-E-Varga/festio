import { GUEST_DATA_RETENTION_DAYS } from "@/lib/config";
import { isPast, shiftDay } from "@/lib/event";
import type { DashboardEvent, HistoryDay } from "@/types/dashboard";

/** What a history step is called on Key dates: `Event.history.<label>`. */
type HistoryLabel = "frozen" | "reopened" | "guestDataDeleted";

/**
 * Key dates' stops for what happened to the event, in the order it
 * happened. A deletion is named plainly: who made it is the Replies box's
 * banner's to say.
 */
export function historyStops(
  history: HistoryDay[],
): { key: string; on: string; label: HistoryLabel }[] {
  return history.map((step, index) => ({
    key: `history-${index}`,
    on: step.on,
    label: step.kind === "dataDeleted" ? "guestDataDeleted" : step.kind,
  }));
}

/** The latest guest data deletion: when it went, by whom, and the totals it kept. */
export function lastDeletion(history: HistoryDay[]): Deletion | undefined {
  return history.findLast((step) => step.kind === "dataDeleted");
}

type Deletion = Extract<HistoryDay, { kind: "dataDeleted" }>;

/** What the Overview's Replies box shows. */
export type RepliesView =
  /* Its replies as they are: live or Hidden (empty or not), or any with replies. */
  | { kind: "replies" }
  /* Frozen or past, and nobody replied: one line says so. */
  | { kind: "nobody" }
  /* Its guest data deleted: who and when, and the totals it kept. */
  | {
      kind: "deleted";
      deletion: Deletion | undefined;
      /* Festio's deletion: the retention window after the event, or after the freeze. */
      festioReason?: FestioReason;
      totals: DashboardEvent["rsvp"];
    };

type FestioReason = "event" | "freeze";

/**
 * The Replies box's state. A deleted event's banner says who deleted its
 * guest data and when (Festio's: after the event or after the freeze), with its coming / not coming totals under it, frozen
 * or not. Reopened, an event starts afresh.
 */
export function repliesView(
  event: Pick<
    DashboardEvent,
    "frozen" | "date" | "countdown" | "dataDeleted" | "history" | "rsvp"
  >,
): RepliesView {
  if (event.dataDeleted) {
    const deletion = lastDeletion(event.history);
    /* No totals on record: the meter reads zero rather than vanishing. */
    const coming = deletion?.coming ?? 0;
    const notComing = deletion?.notComing ?? 0;
    const totals = {
      replied: coming + notComing,
      attending: coming,
      declined: notComing,
    };
    if (deletion?.by !== "festio") return { kind: "deleted", deletion, totals };
    /* Earlier than the event's mark, it came from the freeze. */
    const eventMark = shiftDay(event.date, GUEST_DATA_RETENTION_DAYS);
    const festioReason = deletion.on < eventMark ? "freeze" : "event";
    return { kind: "deleted", deletion, festioReason, totals };
  }
  const over = event.frozen || isPast(event);
  return over && event.rsvp.replied === 0
    ? { kind: "nobody" }
    : { kind: "replies" };
}
