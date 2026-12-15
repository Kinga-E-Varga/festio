import { FREE_EVENT_RESET } from "@/lib/config";
import { todayIn } from "@/lib/event";

/*
 * Days are `YYYY-MM-DD` strings compared as text, so no date maths crosses
 * time zones: "today" is read on one clock (`FREE_EVENT_ZONE`), once.
 */

/** The day the current free period started, `YYYY-MM-DD`, in that zone. */
export function freePeriodStart(
  now: Date,
  timeZone: string,
  reset = FREE_EVENT_RESET,
): string {
  const today = todayIn(timeZone, now);
  const year = Number(today.slice(0, 4));
  return today >= `${year}-${reset}`
    ? `${year}-${reset}`
    : `${year - 1}-${reset}`;
}

/** The day the next free period starts, `YYYY-MM-DD`. */
export function nextFreeDate(
  now: Date,
  timeZone: string,
  reset = FREE_EVENT_RESET,
): string {
  const start = freePeriodStart(now, timeZone, reset);
  return `${Number(start.slice(0, 4)) + 1}-${reset}`;
}

/** True when the account's last free event was saved in the current period. */
export function freeEventUsed(
  lastFreeAt: Date | undefined,
  now: Date,
  timeZone: string,
  reset = FREE_EVENT_RESET,
): boolean {
  if (!lastFreeAt) return false;
  return (
    freePeriodStart(lastFreeAt, timeZone, reset) ===
    freePeriodStart(now, timeZone, reset)
  );
}
