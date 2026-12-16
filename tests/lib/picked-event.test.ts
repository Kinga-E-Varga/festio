import { expect, test } from "vitest";
import { resolvePicked } from "@/lib/picked-event";
import type { PickerEvent } from "@/types/dashboard";

function picker(id: string, over: Partial<PickerEvent> = {}): PickerEvent {
  return {
    id,
    title: id,
    date: "2030-06-01",
    countdown: { value: 10, unit: "week" },
    status: "active",
    archived: false,
    hasDesign: true,
    seatingAvailable: false,
    slug: id,
    ...over,
  };
}

const DELETED = picker("deleted", {
  status: "past",
  archived: true,
  countdown: { value: -20, unit: "week" },
});
const UPCOMING = picker("upcoming");

test("a deleted event's own page picks no other event", () => {
  /* Its Overview is open: another event's pages in the nav would act on that one. */
  expect(resolvePicked([UPCOMING, DELETED], "deleted", "upcoming")).toBe(
    undefined,
  );
});

test("away from a deleted event, the stored one is picked", () => {
  expect(resolvePicked([UPCOMING, DELETED], undefined, "upcoming")).toBe(
    UPCOMING,
  );
});

const FROZEN_PAST = picker("frozen", {
  status: "frozen",
  date: "2030-01-01",
  countdown: { value: -2, unit: "week" },
});

test("with nothing stored, a dated event is picked before a frozen one", () => {
  /* Soonest first, the frozen one's old date sorts it ahead. */
  expect(resolvePicked([FROZEN_PAST, UPCOMING], undefined, undefined)).toBe(
    UPCOMING,
  );
});

test("with only a frozen event ahead, it is picked", () => {
  expect(resolvePicked([FROZEN_PAST, DELETED], undefined, undefined)).toBe(
    FROZEN_PAST,
  );
});
