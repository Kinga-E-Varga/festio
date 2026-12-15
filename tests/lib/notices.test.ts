import { expect, test } from "vitest";
import { eventTodos, hostNotices } from "@/components/dashboard/notices";
import { EMPTY_SUMMARY } from "@/lib/guests";
import type { DashboardEvent } from "@/types/dashboard";

/* A far-off event with nothing to chase: only the setup and visibility to-dos can show. */
function event(over: Partial<DashboardEvent>): DashboardEvent {
  return {
    id: "e1",
    title: "Maria's birthday",
    date: "2030-06-01",
    countdown: { value: 100, unit: "week" },
    visibility: "hidden",
    package: "free",
    language: "en",
    slug: "maria-birthday",
    rsvp: { replied: 0, attending: 0, declined: 0 },
    summary: EMPTY_SUMMARY,
    expectedGuests: 50,
    needsAttention: 0,
    waiting: 0,
    preloaded: false,
    questions: [],
    seatingAvailable: false,
    dataDeleted: false,
    version: 1,
    dataVersion: 0,
    invitationVersion: 0,
    ...over,
  };
}

const keys = (event: DashboardEvent) => eventTodos(event).map((n) => n.key);

test("Hidden, no guest list, default close: hidden, then both setup to-dos", () => {
  expect(keys(event({}))).toEqual(["hidden", "setupGuests", "setupClose"]);
});

test("Hidden, list pre-loaded, close chosen: only hidden", () => {
  expect(
    keys(event({ preloaded: true, repliesCloseAt: "2030-05-30T12:00" })),
  ).toEqual(["hidden"]);
});

test("Hidden with only the list missing: just setupGuests after hidden", () => {
  expect(keys(event({ repliesCloseAt: "2030-05-30T12:00" }))).toEqual([
    "hidden",
    "setupGuests",
  ]);
});

test("Public: setup is over, no setup to-dos", () => {
  expect(keys(event({ visibility: "public" }))).toEqual([]);
});

test("the rail never lists the setup to-dos", () => {
  const rail = hostNotices([event({})]).map((n) => n.key);
  expect(rail).toEqual(["hidden"]);
});
