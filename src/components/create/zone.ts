import { todayIn } from "@/lib/event";

/** The browser's time zone: the new event's, as the server counts its days. */
export function browserZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/** The day after today on that clock, `YYYY-MM-DD`: the date field's `min`. */
export function tomorrowIn(timeZone: string, now: Date): string {
  const day = new Date(`${todayIn(timeZone, now)}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + 1);
  return day.toISOString().slice(0, 10);
}
