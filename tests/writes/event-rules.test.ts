import { Timestamp } from "firebase-admin/firestore";
import { expect, test } from "vitest";
import { writeCancel, writeReopen } from "@/db/writes/event";
import {
  createEvent,
  NOW,
  refusedWith,
  storedEvent,
  TEST_HOST,
} from "../helpers/events";

/*
 * Past and cancelled are the saves' own rules, on the event's clock. NOW is
 * 2029-01-10T12:00Z, the 10th in Bucharest (the tests' events' zone).
 */

const CANCELLED = {
  cancelled: {
    message: "Sorry",
    at: Timestamp.fromDate(new Date("2029-01-05T10:00:00Z")),
  },
};

test("a past event can't be cancelled", async () => {
  const { id } = await createEvent({ date: "2029-01-09" });
  expect(await refusedWith(writeCancel(TEST_HOST, id, "Sorry", NOW))).toBe(
    "notAllowed",
  );
  expect((await storedEvent(id)).cancelled).toBeUndefined();
});

test("an event can still be cancelled on its own day", async () => {
  const { id } = await createEvent({ date: "2029-01-10" });
  await writeCancel(TEST_HOST, id, "Sorry", NOW);
  const { cancelled } = await storedEvent(id);
  expect(cancelled?.message).toBe("Sorry");
  expect(cancelled?.at.toDate().toISOString()).toBe(NOW.toISOString());
});

test("a past cancelled event can't be reopened", async () => {
  const { id } = await createEvent({ date: "2029-01-09", ...CANCELLED });
  expect(await refusedWith(writeReopen(TEST_HOST, id, NOW))).toBe("notAllowed");
  expect((await storedEvent(id)).cancelled).toBeDefined();
});

test("a cancelled event yet to come is reopened", async () => {
  const { id } = await createEvent({ date: "2030-06-15", ...CANCELLED });
  await writeReopen(TEST_HOST, id, NOW);
  expect((await storedEvent(id)).cancelled).toBeUndefined();
});

test("an event that isn't cancelled can't be reopened", async () => {
  const { id } = await createEvent();
  expect(await refusedWith(writeReopen(TEST_HOST, id, NOW))).toBe("notAllowed");
});
