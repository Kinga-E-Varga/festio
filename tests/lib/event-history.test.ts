import { expect, test } from "vitest";
import { historyStops, lastDeletion, repliesView } from "@/lib/event-history";
import type { HistoryDay } from "@/types/dashboard";

const FROZEN: HistoryDay = {
  kind: "frozen",
  on: "2030-01-10",
  by: "host",
};
const REOPENED: HistoryDay = { kind: "reopened", on: "2030-01-12", by: "host" };
const DELETED_BY_HOST: HistoryDay = {
  kind: "dataDeleted",
  on: "2030-01-11",
  by: "host",
  coming: 4,
  notComing: 1,
};
const DELETED_BY_FESTIO: HistoryDay = {
  kind: "dataDeleted",
  on: "2030-08-01",
  by: "festio",
  coming: 7,
  notComing: 2,
};

test("each step is a stop, a deletion named plainly whoever made it", () => {
  expect(
    historyStops([FROZEN, DELETED_BY_HOST, REOPENED, DELETED_BY_FESTIO]),
  ).toEqual([
    { key: "history-0", on: "2030-01-10", label: "frozen" },
    { key: "history-1", on: "2030-01-11", label: "guestDataDeleted" },
    { key: "history-2", on: "2030-01-12", label: "reopened" },
    { key: "history-3", on: "2030-08-01", label: "guestDataDeleted" },
  ]);
});

test("no history, no stops", () => {
  expect(historyStops([])).toEqual([]);
});

test("the latest deletion is the one the guest list names", () => {
  expect(lastDeletion([DELETED_BY_HOST, REOPENED, DELETED_BY_FESTIO])).toBe(
    DELETED_BY_FESTIO,
  );
  expect(lastDeletion([FROZEN, DELETED_BY_HOST, REOPENED])).toBe(
    DELETED_BY_HOST,
  );
});

test("never deleted, no deletion", () => {
  expect(lastDeletion([FROZEN, REOPENED])).toBeUndefined();
});

const AHEAD = { value: 3, unit: "week" as const };
const OVER = { value: -2, unit: "week" as const };
const NO_REPLIES = { replied: 0, attending: 0, declined: 0 };
const SOME_REPLIES = { replied: 3, attending: 2, declined: 1 };

function box(over: Partial<Parameters<typeof repliesView>[0]>) {
  return repliesView({
    frozen: false,
    date: "2030-06-02",
    countdown: AHEAD,
    dataDeleted: false,
    history: [],
    rsvp: NO_REPLIES,
    ...over,
  });
}

test("a live or Hidden event shows its replies as they are, none yet included", () => {
  expect(box({})).toEqual({ kind: "replies" });
  expect(box({ rsvp: SOME_REPLIES })).toEqual({ kind: "replies" });
});

test("a frozen or past event that nobody replied to says so, nothing more", () => {
  expect(box({ frozen: true })).toEqual({ kind: "nobody" });
  expect(box({ countdown: OVER })).toEqual({ kind: "nobody" });
});

test("a frozen or past event with replies shows them as they are", () => {
  expect(box({ frozen: true, rsvp: SOME_REPLIES })).toEqual({
    kind: "replies",
  });
  expect(box({ countdown: OVER, rsvp: SOME_REPLIES })).toEqual({
    kind: "replies",
  });
});

test("frozen, its guest data deleted by the host: the deletion and the totals it kept", () => {
  expect(
    box({
      frozen: true,
      countdown: OVER,
      dataDeleted: true,
      history: [FROZEN, DELETED_BY_HOST],
    }),
  ).toEqual({
    kind: "deleted",
    deletion: DELETED_BY_HOST,
    totals: { replied: 5, attending: 4, declined: 1 },
  });
});

test("past with its guest data deleted: the deletion and the totals it kept", () => {
  /* 2 June 2030 + 60 days = 1 August, the day Festio deleted it: the event's mark. */
  expect(
    box({ countdown: OVER, dataDeleted: true, history: [DELETED_BY_FESTIO] }),
  ).toEqual({
    kind: "deleted",
    deletion: DELETED_BY_FESTIO,
    festioReason: "event",
    totals: { replied: 9, attending: 7, declined: 2 },
  });
});

test("reopened after a deletion it starts fresh, as a live event", () => {
  expect(box({ history: [FROZEN, DELETED_BY_HOST, REOPENED] })).toEqual({
    kind: "replies",
  });
});

test("frozen, its guest data deleted by Festio before the event's mark: it came from the freeze", () => {
  /* 1 December 2030 + 60 days is in January 2031; Festio deleted it on 1 August 2030. */
  expect(
    box({
      frozen: true,
      date: "2030-12-01",
      dataDeleted: true,
      history: [FROZEN, DELETED_BY_FESTIO],
    }),
  ).toEqual({
    kind: "deleted",
    deletion: DELETED_BY_FESTIO,
    festioReason: "freeze",
    totals: { replied: 9, attending: 7, declined: 2 },
  });
});

test("deleted with no totals on record: the meter shows zero, not nothing", () => {
  expect(box({ countdown: OVER, dataDeleted: true, history: [] })).toEqual({
    kind: "deleted",
    deletion: undefined,
    totals: { replied: 0, attending: 0, declined: 0 },
  });
});
