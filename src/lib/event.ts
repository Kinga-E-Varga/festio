import type { CSSProperties } from "react";
import {
  GUEST_DATA_RETENTION_DAYS,
  REPLIES_CLOSING_SOON_DAYS,
  REPLY_CAP_MARGIN,
  REPLY_CAP_MIN_EXTRA,
} from "@/lib/config";
import { BASE_DOMAIN, siteOrigin } from "@/lib/domain";
import { LANGUAGE_LOCALE, type Language } from "@/lib/language";
import type {
  DashboardEvent,
  EventStatus,
  HomeEventRow,
  TimeSpan,
} from "@/types/dashboard";

/**
 * A pile of events still ahead reads soonest first — the next one is the one
 * that needs work. A past pile reads the other way round: the event that has
 * just happened is the one still being tidied up, so it leads.
 *
 * Dates are ISO `YYYY-MM-DD`, which sorts correctly as plain text.
 */
export function orderEvents(
  events: DashboardEvent[],
  status: EventStatus,
): DashboardEvent[] {
  const direction = status === "past" ? -1 : 1;
  return [...events].sort(
    (first, second) => direction * first.date.localeCompare(second.date),
  );
}

/**
 * Home's events as its box lists them: the upcoming soonest first, then
 * the past latest first, each with its status worked out.
 */
export function homeRows(events: DashboardEvent[]): HomeEventRow[] {
  const past = events.filter((event) => eventStatus(event) === "past");
  const upcoming = events.filter((event) => eventStatus(event) !== "past");
  return [...orderEvents(upcoming, "active"), ...orderEvents(past, "past")].map(
    (event) => ({
      id: event.id,
      title: event.title,
      date: event.date,
      countdown: event.countdown,
      rsvp: event.rsvp,
      expectedGuests: event.expectedGuests,
      status: eventStatus(event),
      archived: isArchived(event),
      deletedOn: event.dataDeletedOn,
    }),
  );
}

/**
 * The soonest event still ahead with a date to count down to: not past, not
 * frozen (a frozen one keeps its old date, often passed). Expects soonest first.
 */
export function nextDated<T extends { status: EventStatus }>(
  events: T[],
): T | undefined {
  return events.find(
    (event) => event.status !== "past" && event.status !== "frozen",
  );
}

/**
 * True once the event has happened. Read from the event's own countdown, so
 * it always agrees with the "2 weeks ago" the cards show.
 */
export function isPast(event: { countdown: TimeSpan }): boolean {
  return event.countdown.value < 0;
}

/**
 * Closed by the nightly job, the retention window after the event: the guest
 * data is gone and only the keepsake is left (`invitationKept`).
 */
export function isArchived(event: { closed: boolean }): boolean {
  return event.closed;
}

/** Closed without its invitation: nothing of it is left to show or print. */
export function isGone(
  event: Pick<DashboardEvent, "closed" | "invitationKept">,
): boolean {
  return isArchived(event) && !event.invitationKept;
}

/**
 * The invitation, its print settings and Event settings can't change: from
 * the day after the event, unless frozen, and once closed. The server's
 * `refusePast` holds the same rule.
 */
export function isReadOnly(
  event: Pick<DashboardEvent, "countdown" | "closed" | "frozen">,
): boolean {
  return isArchived(event) || (!event.frozen && isPast(event));
}

/**
 * Which pile an event is in. Active means guests can open the invitation:
 * not Hidden, not frozen. A saved event is always paid for. An archived
 * event is past; a frozen one stays frozen, even past its old date, until
 * it is reopened with a new one.
 */
export function eventStatus(
  event: Pick<DashboardEvent, "countdown" | "visibility" | "closed" | "frozen">,
): EventStatus {
  if (isArchived(event)) return "past";
  /* Frozen waits for a new date, even past its old one. */
  if (event.frozen) return "frozen";
  if (isPast(event)) return "past";
  return event.visibility !== "hidden" ? "active" : "hidden";
}

/** The guest-facing address as shown and printed: the host's slug as a subdomain. */
export function invitationLink(event: { slug: string }): string {
  return `${event.slug}.${BASE_DOMAIN}`;
}

/** The guest-facing address to open or copy. */
export function invitationUrl(event: { slug: string }): string {
  return siteOrigin(event.slug);
}

interface ReplyCounts {
  rsvp: { replied: number; attending: number; declined: number };
  expectedGuests: number;
}

/**
 * The hidden reply cap. Hosts only ever see their expected guests; the form
 * pauses at this number, which sits well above it.
 */
export function replyCap(expectedGuests: number): number {
  const extra = Math.max(
    Math.ceil(expectedGuests * REPLY_CAP_MARGIN),
    REPLY_CAP_MIN_EXTRA,
  );
  return expectedGuests + extra;
}

/** True once replies reach the hidden cap and the form stops taking more. */
export function repliesPaused(event: ReplyCounts): boolean {
  return event.rsvp.replied >= replyCap(event.expectedGuests);
}

/** One event's page in the dashboard: its Overview, or one of the pages under it. */
export function eventPath(id: string, page?: "details" | "guests"): string {
  const overview = `/dashboard/events/${id}`;
  return page ? `${overview}/${page}` : overview;
}

export function floodReportPath(event: { id: string }): string {
  return `${eventPath(event.id)}/report`;
}

/** Replies received as a share of expected guests. May pass 100. */
export function expectedPercent(
  replied: number,
  expectedGuests: number,
): number {
  return expectedGuests > 0
    ? Math.round((replied / expectedGuests) * 100)
    : 100;
}

export type ExpectedLevel = "ok" | "over";

/** How the replies bars are coloured: normal, or at or past expected. */
export function expectedLevel(percent: number): ExpectedLevel {
  return percent >= 100 ? "over" : "ok";
}

/**
 * Yes and no stack against expected guests. Past expected, the bar is full
 * and the two keep their share of the replies.
 */
export function repliesBarVars(event: ReplyCounts): CSSProperties {
  const scale = Math.max(event.expectedGuests, event.rsvp.replied);
  /* Times 100 first, so whole shares stay whole (35 of 125 is 28, not 28.000…04). */
  const attending = scale > 0 ? (event.rsvp.attending * 100) / scale : 0;
  const declined = scale > 0 ? (event.rsvp.declined * 100) / scale : 0;

  return {
    "--attending": `${attending}%`,
    "--declined": `${declined}%`,
  } as CSSProperties;
}

export const HOUR_MS = 3_600_000;
export const DAY_MS = 86_400_000;

/**
 * The same wall-clock time, `days` calendar days on. Not `days × DAY_MS`: a day
 * with a clock change is 23 or 25 hours long.
 */
export function addDays(value: Date, days: number): Date {
  return new Date(
    value.getFullYear(),
    value.getMonth(),
    value.getDate() + days,
    value.getHours(),
    value.getMinutes(),
  );
}

/** A clock or calendar number at two digits: 9 → "09". */
export function pad(part: number): string {
  return String(part).padStart(2, "0");
}

/** "6 September 2026": the long date every card and host screen starts from. */
export const DATE_PARTS: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "long",
  year: "numeric",
};

/** "Wednesday, 9 December 2026": today's date in Home's bar. */
export const TODAY_PARTS = {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
} as const satisfies Intl.DateTimeFormatOptions;

/** "5 Sept": the day and short month alone, for the event picker's list. */
export const PICKER_DATE_PARTS: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "short",
};

/** "5 Sept 2026": the picked event's date, under its name in the picker. */
export const PICKED_DATE_PARTS: Intl.DateTimeFormatOptions = {
  ...PICKER_DATE_PARTS,
  year: "numeric",
};

/** An ISO `YYYY-MM-DD` day, `days` calendar days on. Plain calendar maths: no clock involved. */
export function shiftDay(date: string, days: number): string {
  const day = new Date(`${date}T00:00Z`);
  day.setUTCDate(day.getUTCDate() + days);
  return day.toISOString().slice(0, 10);
}

/** How far `timeZone`'s clock is ahead of UTC at the moment `at`, in ms. */
function zoneOffset(at: number, timeZone: string): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    })
      .formatToParts(at)
      .map((part) => [part.type, Number(part.value)]),
  );
  const wall = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
  return wall - Math.floor(at / 1000) * 1000;
}

/**
 * The real moment a wall-clock time (`YYYY-MM-DDTHH:MM`) is in `timeZone`,
 * whatever clock runs this. The offset is checked again at the answer, so a
 * time just after a clock change lands right.
 */
function zonedTime(local: string, timeZone: string): Date {
  const [day, time] = local.split("T");
  const [year, month, date] = day.split("-").map(Number);
  const [hour, minute, second = 0] = time.split(":").map(Number);
  const wall = Date.UTC(year, month - 1, date, hour, minute, second);
  const guess = wall - zoneOffset(wall, timeZone);
  return new Date(wall - zoneOffset(guess, timeZone));
}

/**
 * The reply form's default close as a wall-clock time: midnight on the day
 * before the event — the project's 24h rule.
 */
function defaultCloseTime(date: string): string {
  return `${shiftDay(date, -1)}T00:00`;
}

/**
 * The reply form's default close, on the clock that reads it: for showing it
 * and for comparing it with other wall-clock times. Against the real now, use
 * `replyCloseAt`.
 */
export function defaultReplyClose(date: string): Date {
  return new Date(defaultCloseTime(date));
}

/**
 * True from the start of the event day on: the date can no longer move.
 * Everything else about the event and its invitation stays editable.
 */
export function dateLocked(event: {
  date: string;
  countdown: TimeSpan;
}): boolean {
  return countdownNow(event) >= new Date(`${event.date}T00:00`);
}

/**
 * When the guest data goes, per the configurable retention window: after the
 * event, or after its freeze if that comes first.
 */
export function deletionDate(event: { date: string; frozenOn?: string }): Date {
  const from =
    event.frozenOn && event.frozenOn < event.date ? event.frozenOn : event.date;
  return addDays(new Date(`${from}T00:00`), GUEST_DATA_RETENTION_DAYS);
}

/** When the reply form closes as a wall-clock time: the host's own, else the default. */
function closeTime(event: { date: string; repliesCloseAt?: string }): string {
  return event.repliesCloseAt ?? defaultCloseTime(event.date);
}

/**
 * When the reply form closes: the host's own time, else the day before. On the
 * clock that reads it, like `defaultReplyClose`: the time the host typed.
 */
export function replyClose(event: {
  date: string;
  repliesCloseAt?: string;
}): Date {
  return new Date(closeTime(event));
}

/** The real moment the reply form closes, on the event's own clock: for checking against now. */
export function replyCloseAt(event: {
  date: string;
  repliesCloseAt?: string;
  timeZone: string;
}): Date {
  return zonedTime(closeTime(event), event.timeZone);
}

/**
 * The moment an event's countdown is counted from — "now", the way its cards
 * say "in 2 days".
 */
export function countdownNow(event: {
  date: string;
  countdown: TimeSpan;
}): Date {
  const { value, unit } = event.countdown;
  const midnight = new Date(`${event.date}T00:00`);
  if (unit === "day") return addDays(midnight, -value);
  if (unit === "week") return addDays(midnight, -7 * value);
  return new Date(midnight.getTime() - value * SPAN_MS[unit]);
}

export type ReplyWindow = "open" | "soon" | "closed";

const SPAN_MS: Record<TimeSpan["unit"], number> = {
  minute: 60_000,
  hour: 3_600_000,
  day: DAY_MS,
  week: 7 * DAY_MS,
};

/** Open, closing within the warning window, or already closed. */
export function replyWindow(event: {
  countdown: TimeSpan;
  repliesCloseIn?: TimeSpan;
}): ReplyWindow {
  if (isPast(event)) return "closed";
  const span = event.repliesCloseIn;
  if (!span) return "open";
  const ms = span.value * SPAN_MS[span.unit];
  if (ms <= 0) return "closed";
  return ms <= REPLIES_CLOSING_SOON_DAYS * DAY_MS ? "soon" : "open";
}

export function isRealDate(value: Date): boolean {
  return !Number.isNaN(value.getTime());
}

/** "6 September 2026", in the language it is read in. */
export function formatEventDate(
  value: Date,
  language: Language,
  parts: Intl.DateTimeFormatOptions = DATE_PARTS,
): string {
  return value.toLocaleDateString(LANGUAGE_LOCALE[language], parts);
}

/** An ISO `YYYY-MM-DD` day as `formatEventDate` writes it. */
export function formatDay(
  date: string,
  language: Language,
  parts?: Intl.DateTimeFormatOptions,
): string {
  return formatEventDate(new Date(`${date}T00:00`), language, parts);
}

/** The day a simple printable's second line asks to reply before, in the invitation's language: when the reply form closes. */
export function defaultNoteDate(
  event: { date: string; repliesCloseAt?: string },
  language: Language,
): string {
  return formatEventDate(replyClose(event), language);
}

/** "in 2 days", "12 weeks ago", "today" — counted from now, in numbers but for today. */
export function formatRelative(span: TimeSpan, language: Language): string {
  return new Intl.RelativeTimeFormat(LANGUAGE_LOCALE[language], {
    numeric: span.value === 0 ? "auto" : "always",
  }).format(span.value, span.unit);
}

/** How far `to` is from `from`, in days up to two weeks, in weeks after: for `formatRelative`. */
export function spanBetween(from: Date, to: Date): TimeSpan {
  const days = Math.round((to.getTime() - from.getTime()) / DAY_MS);
  return Math.abs(days) < 14
    ? { value: days, unit: "day" }
    : { value: Math.round(days / 7), unit: "week" };
}

/** "30 hours" — a length of time on its own, for a sentence to place. */
export function formatDuration(span: TimeSpan, language: Language): string {
  return new Intl.NumberFormat(LANGUAGE_LOCALE[language], {
    style: "unit",
    unit: span.unit,
    unitDisplay: "long",
  }).format(span.value);
}

/** "5 September 2026, 00:00" — the long form, behind `formatDeadline`. */
function formatStamp(
  value: Date,
  language: Language,
  parts: Intl.DateTimeFormatOptions,
): string {
  return `${formatEventDate(value, language, parts)}, ${pad(value.getHours())}:${pad(value.getMinutes())}`;
}

/**
 * A deadline as a host would say it out loud: the date on its own when it
 * falls at midnight, and the date plus the time when the hour carries meaning.
 * Midnight is the shape a date with no time of day takes once it is parsed, so
 * stating "00:00" back would only ever be noise.
 */
export function formatDeadline(
  value: Date,
  language: Language,
  parts: Intl.DateTimeFormatOptions = DATE_PARTS,
): string {
  const midnight = value.getHours() === 0 && value.getMinutes() === 0;
  return midnight
    ? formatEventDate(value, language, parts)
    : formatStamp(value, language, parts);
}

/** The `YYYY-MM-DDTHH:MM` shape a `datetime-local` input expects. */
export function toDateTimeLocal(value: Date): string {
  return (
    `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}` +
    `T${pad(value.getHours())}:${pad(value.getMinutes())}`
  );
}

/** Today's calendar day, `YYYY-MM-DD`, on the event's own clock. */
export function todayIn(timeZone: string, now: Date): string {
  return now.toLocaleDateString("en-CA", { timeZone });
}

/**
 * True once the event's day has passed on its own clock: the saves' "past",
 * agreeing with `isPast` (the countdown the cards read).
 */
export function pastOn(
  event: { date: string; timeZone: string },
  now: Date,
): boolean {
  return todayIn(event.timeZone, now) > event.date;
}

/**
 * How far `to` is from `now`, in the unit a person would say it in: minutes
 * within the hour, hours within two days, days within two weeks, then weeks.
 * Negative is in the past.
 */
export function spanFrom(now: Date, to: Date): TimeSpan {
  const ms = to.getTime() - now.getTime();
  const size = Math.abs(ms);
  const unit: TimeSpan["unit"] =
    size < SPAN_MS.hour
      ? "minute"
      : size < 2 * DAY_MS
        ? "hour"
        : size < 14 * DAY_MS
          ? "day"
          : "week";
  return { value: Math.round(ms / SPAN_MS[unit]), unit };
}

/* The part of a title before " — ", which is how the notices and the latest replies name an event. */
export function shortTitle(event: { title: string }): string {
  return event.title.split(" — ")[0];
}
