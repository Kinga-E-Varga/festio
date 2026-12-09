import { Timestamp } from "firebase-admin/firestore";
import { expect, test, vi } from "vitest";
import { db } from "@/db/admin";
import { paths } from "@/db/paths";
import { deleteEventData, deleteOwnEventData } from "@/db/writes/delete-event";
import { EMPTY_COUNTS, EMPTY_SUMMARY } from "@/lib/guests";
import {
  createEvent,
  NOW,
  refusedWith,
  storedEvent,
  TEST_HOST,
} from "../helpers/events";
import { upload, uploaded } from "../helpers/uploads";

/*
 * The host's Delete now: only a past or cancelled event of theirs, leaving
 * the leftover the nightly job leaves too. NOW is the 10th in Bucharest.
 */

const CANCELLED_AT = Timestamp.fromDate(new Date("2029-01-05T10:00:00Z"));

test("an event yet to come, not cancelled, can't be deleted", async () => {
  const { id, doc } = await createEvent({ date: "2030-06-15" });
  expect(await refusedWith(deleteOwnEventData(TEST_HOST, id, NOW))).toBe(
    "notAllowed",
  );
  expect(await storedEvent(id)).toEqual(doc);
});

test("another host's event is not found", async () => {
  const { id } = await createEvent({ date: "2029-01-09" });
  expect(await refusedWith(deleteOwnEventData("someone-else", id, NOW))).toBe(
    "notFound",
  );
  expect((await storedEvent(id)).dataDeleted).toBe(false);
});

test("a past event becomes its leftover, keeping who came", async () => {
  const { id } = await createEvent({
    date: "2029-01-09",
    visibility: "protected",
    password: "abcd",
    print: { shape: "flat", tinted: true, headline: "Hi", note: "Reply" },
    counts: {
      coming: 3,
      notComing: 2,
      needsAttention: 1,
      needsAttentionNoList: 1,
      waiting: 4,
      seatingWarnings: 1,
    },
  });
  await deleteOwnEventData(TEST_HOST, id, NOW);
  const left = await storedEvent(id);
  expect(left.dataDeleted).toBe(true);
  expect(left.visibility).toBe("hidden");
  expect(left.counts).toEqual({ ...EMPTY_COUNTS, coming: 3, notComing: 2 });
  expect(left.summary).toEqual(EMPTY_SUMMARY);
  expect(left.questions).toEqual([]);
  expect(left.password).toBeUndefined();
  expect(left.print).toBeUndefined();
  expect(left.cancelled).toBeUndefined();
});

test("a cancelled event yet to come is deleted, keeping when it was cancelled", async () => {
  const { id } = await createEvent({
    date: "2030-06-15",
    cancelled: { message: "Sorry", at: CANCELLED_AT },
  });
  await deleteOwnEventData(TEST_HOST, id, NOW);
  const left = await storedEvent(id);
  expect(left.dataDeleted).toBe(true);
  expect(left.cancelled?.message).toBe("");
  expect(left.cancelled?.at.toDate()).toEqual(CANCELLED_AT.toDate());
});

test("the event's uploads go, another event's stay", async () => {
  const { id } = await createEvent({ date: "2029-01-09" });
  await upload(`events/${id}/a.webp`);
  await upload(`events/${id}x/b.webp`);
  await deleteOwnEventData(TEST_HOST, id, NOW);
  expect(await uploaded(`events/${id}/a.webp`)).toBe(false);
  expect(await uploaded(`events/${id}x/b.webp`)).toBe(true);
});

test("a reply saved while the data is being deleted goes too", async () => {
  const { id } = await createEvent({ date: "2029-01-09" });
  const late = db.doc(paths.reply(id, "late"));
  /* The reply lands after the parts are gone, just before the card is stripped. */
  const original = db.runTransaction.bind(db);
  const spy = vi
    .spyOn(db, "runTransaction")
    .mockImplementationOnce(async (update, options) => {
      await late.set({ status: "going", people: [] });
      return original(update, options);
    });
  try {
    await deleteEventData(id, NOW);
  } finally {
    spy.mockRestore();
  }
  expect((await late.get()).exists).toBe(false);
  expect((await storedEvent(id)).dataDeleted).toBe(true);
});

test("a run stopped while deleting the parts leaves the card whole, and the next finishes", async () => {
  const { id, doc } = await createEvent({ date: "2029-01-09" });
  await db.doc(paths.reply(id, "r1")).set({ status: "going", people: [] });
  /* The first run stops while the parts go: the card must still be whole. */
  const spy = vi
    .spyOn(db, "recursiveDelete")
    .mockRejectedValueOnce(new Error("stopped"));
  try {
    await expect(deleteEventData(id, NOW)).rejects.toThrow("stopped");
  } finally {
    spy.mockRestore();
  }
  expect(await storedEvent(id)).toEqual(doc);

  await deleteEventData(id, NOW);
  expect((await storedEvent(id)).dataDeleted).toBe(true);
  expect((await db.collection(paths.replies(id)).get()).size).toBe(0);
});

test("a leftover is left as it is", async () => {
  const { id, doc } = await createEvent({
    date: "2028-01-01",
    dataDeleted: true,
    visibility: "hidden",
    version: 4,
  });
  await deleteEventData(id, NOW);
  expect(await storedEvent(id)).toEqual(doc);
  expect((await db.doc(paths.slug(doc.slug)).get()).exists).toBe(false);
});
