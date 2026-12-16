import { expect, test } from "vitest";
import { eventStatus, isReadOnly } from "@/lib/event";

const AHEAD = { value: 3, unit: "week" as const };
const OVER = { value: -1, unit: "day" as const };

function status(over: Partial<Parameters<typeof eventStatus>[0]>) {
  return eventStatus({
    countdown: AHEAD,
    visibility: "public",
    closed: false,
    frozen: false,
    ...over,
  });
}

test("a frozen event still ahead is Frozen", () => {
  expect(status({ frozen: true })).toBe("frozen");
});

test("a frozen event stays Frozen past its old date: it waits for a new one", () => {
  expect(status({ frozen: true, countdown: OVER })).toBe("frozen");
});

test("a past event that isn't frozen is Past", () => {
  expect(status({ countdown: OVER })).toBe("past");
});

test("a closed event is Past, even one frozen", () => {
  expect(status({ frozen: true, closed: true })).toBe("past");
});

test("read only: a past event, a closed one; never a frozen one or one ahead", () => {
  const readOnly = (over: Partial<Parameters<typeof isReadOnly>[0]>) =>
    isReadOnly({ countdown: AHEAD, closed: false, frozen: false, ...over });
  expect(readOnly({})).toBe(false);
  expect(readOnly({ countdown: OVER })).toBe(true);
  expect(readOnly({ closed: true })).toBe(true);
  expect(readOnly({ frozen: true, countdown: OVER })).toBe(false);
  /* Today is the event's day: still editable. */
  expect(readOnly({ countdown: { value: 0, unit: "hour" } })).toBe(false);
});
