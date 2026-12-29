import { expect, test } from "vitest";
import { navPages } from "@/components/dashboard/event-nav/pages";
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

test("on a closed event's own page it is the one picked, not another", () => {
  /* Its Overview is open: another event's pages in the nav would act on that one. */
  expect(resolvePicked([UPCOMING, DELETED], "deleted", "upcoming")).toBe(
    DELETED,
  );
});

test("a closed event's nav has its Overview alone", () => {
  expect(navPages(DELETED).map((page) => [page.key, page.href])).toEqual([
    ["overview", "/dashboard/events/deleted"],
  ]);
  expect(navPages(UPCOMING)).toHaveLength(7);
});

test("a past event's nav has no Seating chart, still greyed on one ahead or frozen", () => {
  const seating = (event: PickerEvent) =>
    navPages(event).find((page) => page.key === "seating");
  expect(seating(picker("past", { status: "past" }))).toBeUndefined();
  expect(navPages(picker("past", { status: "past" }))).toHaveLength(6);
  expect(seating(UPCOMING)?.disabledKey).toBeTruthy();
  expect(
    seating(picker("frozen", { status: "frozen" }))?.disabledKey,
  ).toBeTruthy();
});

test("a past event's invitation opens in a tab of its own, a coming one's editor doesn't", () => {
  const invitation = (event: PickerEvent) =>
    navPages(event).find((page) => page.key === "invitation");
  expect(invitation(picker("past", { status: "past" }))?.external).toBe(true);
  expect(invitation(UPCOMING)?.external).toBeFalsy();
});

test("a closed event stored from before is never picked away from its page", () => {
  expect(resolvePicked([UPCOMING, DELETED], undefined, "deleted")).toBe(
    UPCOMING,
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
