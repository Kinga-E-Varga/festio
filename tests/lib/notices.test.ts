import { expect, test } from "vitest";
import {
  eventTodos,
  hostNotices,
  noticeHref,
} from "@/components/dashboard/notices";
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
    templateId: "wolf-dance",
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
    closed: false,
    history: [],
    dataDeletedOn: null,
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

const FROZEN = event({
  frozen: true,
  frozenOn: "2030-03-02",
  visibility: "hidden",
});

test("a frozen event's only to-do is the freeze, with its day: no deadline", () => {
  const todos = eventTodos(FROZEN);
  expect(todos.map((n) => n.key)).toEqual(["frozen"]);
  expect(todos[0]).toMatchObject({ tone: "frozen", frozenOn: "2030-03-02" });
  expect(todos[0].span).toBeUndefined();
  expect(todos[0].eventDate).toBeUndefined();
});

test("the freeze to-do opens the event's settings, where Reopen is", () => {
  expect(noticeHref(eventTodos(FROZEN)[0])).toBe(
    "/dashboard/events/e1/details",
  );
});

test("the rail lists nothing for a frozen event still ahead", () => {
  expect(hostNotices([FROZEN])).toEqual([]);
});

test("past its old date, a frozen event still has only the freeze to-do, and nothing on the rail", () => {
  const over = { ...FROZEN, countdown: { value: -1, unit: "day" as const } };
  expect(eventTodos(over).map((n) => n.key)).toEqual(["frozen"]);
  expect(hostNotices([over])).toEqual([]);
});

const PAST = event({
  countdown: { value: -1, unit: "day" },
  visibility: "public",
});
const THREE = { replied: 3, attending: 2, declined: 1 };

test("past with replies, or names still on the list: a to-do to export the guest data", () => {
  expect(keys({ ...PAST, rsvp: THREE })).toContain("deleting");
  expect(keys({ ...PAST, preloaded: true, waiting: 2 })).toContain("deleting");
});

test("past with no guest data, or with it deleted: nothing to export", () => {
  expect(keys(PAST)).not.toContain("deleting");
  expect(keys({ ...PAST, rsvp: THREE, dataDeleted: true })).not.toContain(
    "deleting",
  );
});
