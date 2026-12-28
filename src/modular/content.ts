import { addDays, formatDay, isRealDate } from "@/lib/event";
import {
  isLocalPhoto,
  isPhotoPath,
  isSamplePhoto,
  photoUrl,
} from "@/lib/photos";
import { LANGUAGE_LOCALE, type Language } from "@/lib/language";
import type {
  Group,
  ListItem,
  SectionDefinition,
  SectionValues,
  ToggleField,
} from "@/types/modular";

const SECOND_MS = 1000;
const MINUTE_MS = 60 * SECOND_MS;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/** `HH:MM`, 24-hour — what a `time` field holds. */
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** One plain value; empty when the field is missing or is a list. */
export function text(values: SectionValues, id: string): string {
  const value = values[id];
  return typeof value === "string" ? value : "";
}

/** One `toggle` field: on unless it is set off. */
export function isOn(values: SectionValues, id: string): boolean {
  return values[id] !== false;
}

/** A switch as it stands: an `off` one only once switched on, any other as `isOn`. */
export function switchOn(values: SectionValues, field: ToggleField): boolean {
  return field.off ? values[field.id] === true : isOn(values, field.id);
}

function isGroup(item: ListItem | Group): item is Group {
  return typeof item.values === "object";
}

/** One list's items; empty when the field is missing or is not a list. */
export function list(values: SectionValues, id: string): ListItem[] {
  const value = values[id];
  if (!Array.isArray(value)) return [];
  return (value as (ListItem | Group)[]).filter(
    (item): item is ListItem => !isGroup(item),
  );
}

/** One `groups` field's groups; empty when the field is missing or is not one. */
export function groups(values: SectionValues, id: string): Group[] {
  const value = values[id];
  if (!Array.isArray(value)) return [];
  return (value as (ListItem | Group)[]).filter(isGroup);
}

function day(iso: string): Date {
  return new Date(`${iso}T00:00`);
}

/** "Saturday", in the invitation's language. */
export function weekday(iso: string, language: Language): string {
  return day(iso).toLocaleDateString(LANGUAGE_LOCALE[language], {
    weekday: "long",
  });
}

/** "September", or "Sep" when `short`, in the invitation's language. */
export function monthName(
  iso: string,
  language: Language,
  short = false,
): string {
  return day(iso).toLocaleDateString(LANGUAGE_LOCALE[language], {
    month: short ? "short" : "long",
  });
}

/**
 * The days from `reach` before `iso` to `reach` after, in order: each its
 * distance from it, its day of the month and its short weekday ("Thu"), in
 * the invitation's language.
 */
export function daysAround(
  iso: string,
  language: Language,
  reach: number,
): { offset: number; date: number; weekday: string }[] {
  const start = day(iso);
  return Array.from({ length: reach * 2 + 1 }, (_, at) => {
    const offset = at - reach;
    const date = addDays(start, offset);
    return {
      offset,
      date: date.getDate(),
      weekday: date.toLocaleDateString(LANGUAGE_LOCALE[language], {
        weekday: "short",
      }),
    };
  });
}

/** 18 — the day of the month. */
export function dayOfMonth(iso: string): number {
  return day(iso).getDate();
}

/** 2027. */
export function yearOf(iso: string): number {
  return day(iso).getFullYear();
}

/** IX — the month in Roman numerals, the same in every language, as on a postmark. */
export function romanMonth(iso: string): string {
  return [
    "I",
    "II",
    "III",
    "IV",
    "V",
    "VI",
    "VII",
    "VIII",
    "IX",
    "X",
    "XI",
    "XII",
  ][day(iso).getMonth()];
}

/**
 * A schedule day's date, always written the same way: EN "Friday · 17 Sept",
 * RO "Vineri · 17 sept.", HU "Péntek · szept. 17.". Empty when it is not a
 * real day.
 */
export function scheduleDay(iso: string, language: Language): string {
  const date = day(iso);
  if (!isRealDate(date)) return "";
  const locale = LANGUAGE_LOCALE[language];
  const name = date.toLocaleDateString(locale, { weekday: "long" });
  return `${name.charAt(0).toLocaleUpperCase(locale)}${name.slice(1)} · ${shortDay(iso, language)}`;
}

/** "18 Sept", in the invitation's language; empty for no real date. */
export function shortDay(iso: string, language: Language): string {
  const date = day(iso);
  return isRealDate(date)
    ? date.toLocaleDateString(LANGUAGE_LOCALE[language], {
        day: "numeric",
        month: "short",
      })
    : "";
}

/** A date in numbers, "2027-09-18" as 18, 09 and 2027: Hungarian writes the year, then the month, first. */
export function dateParts(iso: string, language: Language) {
  const [year = "", month = "", day = ""] = iso.split("-");
  const yearFirst = language === "hu";
  return { year, dayMonth: yearFirst ? [month, day] : [day, month], yearFirst };
}

/** "18 September 2027", in the invitation's language. */
export function longDate(iso: string, language: Language): string {
  return formatDay(iso, language);
}

/** When the event's day begins, in the guest's own clock: its midnight. */
export function eventStart(iso: string): Date {
  return day(iso);
}

/**
 * A `time` value in its two parts: EN `{ clock: "3:30", meridiem: "pm" }`,
 * RO and HU `{ clock: "15:30", meridiem: "" }`. Anything that is not
 * `HH:MM` is the clock as typed.
 */
export function timeParts(
  time: string,
  language: Language,
): { clock: string; meridiem: string } {
  if (!TIME.test(time) || language !== "en")
    return { clock: time, meridiem: "" };
  const [hours, minutes] = time.split(":");
  const hour = Number(hours);
  return {
    clock: `${hour % 12 || 12}:${minutes}`,
    meridiem: hour < 12 ? "am" : "pm",
  };
}

/** A `time` value as the invitation writes it: EN "3:30 pm", RO and HU "15:30". */
export function formatTime(time: string, language: Language): string {
  const { clock, meridiem } = timeParts(time, language);
  return meridiem ? `${clock} ${meridiem}` : clock;
}

export interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

/** What is left until `target`, never below zero. */
export function timeLeft(target: Date, now: number): TimeLeft {
  const left = Math.max(0, target.getTime() - now);
  return {
    days: Math.floor(left / DAY_MS),
    hours: Math.floor(left / HOUR_MS) % 24,
    minutes: Math.floor(left / MINUTE_MS) % 60,
    seconds: Math.floor(left / SECOND_MS) % 60,
  };
}

/**
 * A photo's address, only when `next/image` can draw it: a path on this site,
 * a stored photo (served by `/api/photos`) or, in the editor, a picked one's
 * `blob:` URL.
 */
export function imageSrc(value: string): string | null {
  if (isPhotoPath(value)) return photoUrl(value);
  if (isLocalPhoto(value)) return value;
  return isSamplePhoto(value) ? value : null;
}

/**
 * A web address a host typed, only when it is one: anything but http(s) is
 * dropped, so a link on the invitation can never run script.
 */
export function safeLink(value: string | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.href
      : null;
  } catch {
    return null;
  }
}

/**
 * Whether a section has anything for the host to edit: the Content tab
 * leaves it out if not. Here, not in `fields.ts`, so the guest page's
 * `ModularInvitation` can ask without pulling the editor's samples in.
 */
export function hasContent(definition: SectionDefinition): boolean {
  return definition.fields.length > 0;
}
