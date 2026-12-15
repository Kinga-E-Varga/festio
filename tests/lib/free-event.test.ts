import { expect, test } from "vitest";
import { freeEventUsed, freePeriodStart, nextFreeDate } from "@/lib/free-event";

const BUC = "Europe/Bucharest"; // UTC+2 in winter

test("the period starts on 1 January", () => {
  expect(freePeriodStart(new Date("2027-03-10T12:00:00Z"), BUC)).toBe(
    "2027-01-01",
  );
  expect(nextFreeDate(new Date("2027-03-10T12:00:00Z"), BUC)).toBe(
    "2028-01-01",
  );
});

test("New Year comes by the event's own clock", () => {
  // 23:30 UTC on 31 Dec is 01:30 on 1 Jan in Bucharest
  expect(freePeriodStart(new Date("2026-12-31T23:30:00Z"), BUC)).toBe(
    "2027-01-01",
  );
  expect(freePeriodStart(new Date("2026-12-31T21:30:00Z"), BUC)).toBe(
    "2026-01-01",
  );
});

test("a later reset day moves the period", () => {
  expect(freePeriodStart(new Date("2027-03-10T12:00:00Z"), BUC, "09-01")).toBe(
    "2026-09-01",
  );
  expect(nextFreeDate(new Date("2027-03-10T12:00:00Z"), BUC, "09-01")).toBe(
    "2027-09-01",
  );
  expect(freePeriodStart(new Date("2027-09-01T10:00:00Z"), BUC, "09-01")).toBe(
    "2027-09-01",
  );
});

test("used only within the same period", () => {
  const now = new Date("2027-12-31T12:00:00Z");
  expect(freeEventUsed(undefined, now, BUC)).toBe(false);
  expect(freeEventUsed(new Date("2027-01-01T00:30:00+02:00"), now, BUC)).toBe(
    true,
  );
  expect(
    freeEventUsed(
      new Date("2026-12-31T23:30:00+02:00"),
      new Date("2027-01-02T12:00:00Z"),
      BUC,
    ),
  ).toBe(false);
});
