import { Timestamp } from "firebase-admin/firestore";
import { expect, test, vi } from "vitest";
import { auth, db } from "@/db/admin";
import { paths } from "@/db/paths";
import { paymentSchema } from "@/db/schemas/payment";
import {
  DeletionUnfinished,
  deleteOwnAccount,
  finishAccountDeletion,
  finishIfMarked,
} from "@/db/writes/account";
import { deleteOwnEventData } from "@/db/writes/delete-event";
import { newId } from "@/lib/id";
import { createEvent, NOW, refusedWith, storedEvent } from "../helpers/events";
import { loginGone, newHost } from "../helpers/hosts";
import { upload, uploaded } from "../helpers/uploads";

/*
 * A host deleting their own account: what blocks it, what goes (the card, the
 * login, every event with everything in it and its uploads), what stays (the
 * links blocked for a year, payment cards, other hosts), the sessions ended,
 * and a stop halfway finished by a retry. Written from the spec, before the
 * code. NOW is 2029-01-10T12:00Z: the 10th in Bucharest, so an event on the
 * 10th is still on, the 9th is past. NOW + 365 days is 2030-01-10T12:00Z.
 */

const BLOCKED_UNTIL = "2030-01-10T12:00:00.000Z";

async function exists(path: string): Promise<boolean> {
  return (await db.doc(path).get()).exists;
}

async function reply(id: string, replyId: string): Promise<void> {
  await db.doc(paths.reply(id, replyId)).set({ status: "going", people: [] });
}

test("an upcoming event blocks it, and nothing changes", async () => {
  const uid = await newHost();
  const { id, doc } = await createEvent({ hostId: uid, date: "2030-06-15" });
  expect(await refusedWith(deleteOwnAccount(uid, NOW))).toBe("activeEvents");
  expect((await db.doc(paths.user(uid)).get()).data()?.deletingAt).toBe(
    undefined,
  );
  expect(await storedEvent(id)).toEqual(doc);
  await expect(auth.getUser(uid)).resolves.toBeDefined();
});

test("a Hidden free event blocks it too", async () => {
  const uid = await newHost();
  await createEvent({
    hostId: uid,
    visibility: "hidden",
    package: "free",
    date: "2030-06-15",
  });
  expect(await refusedWith(deleteOwnAccount(uid, NOW))).toBe("activeEvents");
});

test("an event today on its own clock blocks it", async () => {
  const uid = await newHost();
  await createEvent({ hostId: uid, date: "2029-01-10" });
  expect(await refusedWith(deleteOwnAccount(uid, NOW))).toBe("activeEvents");
});

test("past, frozen and already-deleted events don't block, and all go", async () => {
  const uid = await newHost();
  const past = await createEvent({ hostId: uid, date: "2029-01-09" });
  await reply(past.id, "r1");
  await upload(`events/${past.id}/a.webp`);
  const frozen = await createEvent({
    hostId: uid,
    date: "2030-06-15",
    frozen: {
      message: "Sorry",
      at: Timestamp.fromDate(new Date("2029-01-05T10:00:00Z")),
    },
  });
  const left = await createEvent({
    hostId: uid,
    date: "2028-01-01",
    dataDeleted: true,
    visibility: "hidden",
  });

  await deleteOwnAccount(uid, NOW);

  for (const { id } of [past, frozen, left])
    expect(await exists(paths.event(id))).toBe(false);
  expect(await exists(paths.reply(past.id, "r1"))).toBe(false);
  expect(await uploaded(`events/${past.id}/a.webp`)).toBe(false);
  expect(await exists(paths.user(uid))).toBe(false);
  expect(await loginGone(uid)).toBe(true);
});

test("a kept invitation goes with the account", async () => {
  const uid = await newHost();
  const { id } = await createEvent({ hostId: uid, date: "2029-01-09" });
  await db.doc(paths.invitation(id)).set({ fields: { names: "A & B" } });
  await upload(`events/${id}/a.webp`);
  /* The host deletes the guest data first: the invitation stays. */
  await deleteOwnEventData(uid, id, NOW);
  expect(await exists(paths.invitation(id))).toBe(true);

  await deleteOwnAccount(uid, NOW);

  expect(await exists(paths.event(id))).toBe(false);
  expect(await exists(paths.invitation(id))).toBe(false);
  expect(await uploaded(`events/${id}/a.webp`)).toBe(false);
});

test("the links stay blocked for the year", async () => {
  const uid = await newHost();
  const { id, doc } = await createEvent({ hostId: uid, date: "2029-01-09" });
  await deleteOwnAccount(uid, NOW);
  const slug = (await db.doc(paths.slug(doc.slug)).get()).data();
  expect(slug?.eventId).toBe(id);
  expect((slug?.blockedUntil as Timestamp).toDate().toISOString()).toBe(
    BLOCKED_UNTIL,
  );
});

test("another host's events, card and login stay", async () => {
  const uid = await newHost();
  await createEvent({ hostId: uid, date: "2029-01-09" });
  const other = await newHost();
  const kept = await createEvent({ hostId: other, date: "2030-06-15" });
  const card = (await db.doc(paths.user(other)).get()).data();

  await deleteOwnAccount(uid, NOW);

  expect((await db.doc(paths.user(other)).get()).data()).toEqual(card);
  expect(await storedEvent(kept.id)).toEqual(kept.doc);
  await expect(auth.getUser(other)).resolves.toBeDefined();
});

test("payment cards stay", async () => {
  const uid = await newHost();
  const { id } = await createEvent({ hostId: uid, date: "2029-01-09" });
  const payment = paymentSchema.parse({
    hostId: uid,
    eventId: id,
    product: "freeToStandard",
    amount: 10000,
    currency: "RON",
    date: Timestamp.fromDate(new Date("2028-12-01T10:00:00Z")),
    orderId: `order-${newId()}`,
    status: "paid",
  });
  const ref = db.collection(paths.payments).doc(newId());
  await ref.set(payment);

  await deleteOwnAccount(uid, NOW);

  expect((await ref.get()).data()).toEqual(payment);
});

test("an unreadable event card still goes", async () => {
  const uid = await newHost();
  const id = newId();
  await db.doc(paths.event(id)).set({ hostId: uid, title: 5 });
  await reply(id, "r1");

  await deleteOwnAccount(uid, NOW);

  expect(await exists(paths.event(id))).toBe(false);
  expect(await exists(paths.reply(id, "r1"))).toBe(false);
});

test("an unreadable event card's link stays blocked for the year", async () => {
  const uid = await newHost();
  const id = newId();
  const slug = `slug-${newId()}`;
  await db.doc(paths.event(id)).set({ hostId: uid, title: 5, slug });
  await db.doc(paths.slug(slug)).set({ eventId: id });

  await deleteOwnAccount(uid, NOW);

  expect(await exists(paths.event(id))).toBe(false);
  const card = (await db.doc(paths.slug(slug)).get()).data();
  expect(card).toEqual({
    eventId: id,
    blockedUntil: Timestamp.fromDate(new Date(BLOCKED_UNTIL)),
  });
});

test("stopped halfway, the account stays marked and a retry finishes it", async () => {
  const uid = await newHost();
  const { id } = await createEvent({ hostId: uid, date: "2029-01-09" });
  await reply(id, "r1");
  const spy = vi
    .spyOn(db, "recursiveDelete")
    .mockRejectedValueOnce(new Error("stopped"));
  try {
    await expect(deleteOwnAccount(uid, NOW)).rejects.toThrow();
  } finally {
    spy.mockRestore();
  }
  const card = (await db.doc(paths.user(uid)).get()).data();
  expect((card?.deletingAt as Timestamp).toDate()).toEqual(NOW);
  await expect(auth.getUser(uid)).resolves.toBeDefined();

  await expect(deleteOwnAccount(uid, NOW)).resolves.toBeUndefined();
  expect(await exists(paths.user(uid))).toBe(false);
  expect(await exists(paths.event(id))).toBe(false);
  expect(await loginGone(uid)).toBe(true);
});

test("every session is ended before the login goes", async () => {
  const uid = await newHost();
  await createEvent({ hostId: uid, date: "2029-01-09" });
  const created = new Date(
    (await auth.getUser(uid)).tokensValidAfterTime ?? 0,
  ).getTime();
  /* Tokens are stamped to the second: wait past the login's own second. */
  await new Promise((resolve) => setTimeout(resolve, 1100));
  const before = Math.floor(Date.now() / 1000) * 1000;
  const spy = vi
    .spyOn(auth, "deleteUser")
    .mockRejectedValueOnce(new Error("stopped"));
  try {
    await expect(deleteOwnAccount(uid, NOW)).rejects.toThrow();
  } finally {
    spy.mockRestore();
  }
  const validAfter = new Date(
    (await auth.getUser(uid)).tokensValidAfterTime ?? 0,
  ).getTime();
  expect(validAfter).toBeGreaterThanOrEqual(before);
  expect(validAfter).toBeGreaterThan(created);
  expect(
    (await db.doc(paths.user(uid)).get()).data()?.deletingAt,
  ).toBeDefined();
  /* Leaves nothing marked for the job's tests. */
  await finishAccountDeletion(uid, NOW);
});

test("a login already gone doesn't stop the rest", async () => {
  const uid = await newHost();
  const { id } = await createEvent({ hostId: uid, date: "2029-01-09" });
  await db.doc(paths.user(uid)).update({ deletingAt: Timestamp.fromDate(NOW) });
  await auth.deleteUser(uid);

  await expect(finishAccountDeletion(uid, NOW)).resolves.toBeUndefined();

  expect(await exists(paths.user(uid))).toBe(false);
  expect(await exists(paths.event(id))).toBe(false);
});

test("an event past on its own clock doesn't block, though the server's day hasn't ended", async () => {
  /* 01:30 on the 11th in Bucharest, 18:30 on the 10th in New York (the test TZ). */
  const now = new Date("2029-01-10T23:30:00Z");
  const uid = await newHost();
  const { id, doc } = await createEvent({
    hostId: uid,
    date: "2029-01-10",
    timeZone: "Europe/Bucharest",
  });

  await deleteOwnAccount(uid, now);

  expect(await exists(paths.event(id))).toBe(false);
  expect(await exists(paths.user(uid))).toBe(false);
  expect(await loginGone(uid)).toBe(true);
  const slug = (await db.doc(paths.slug(doc.slug)).get()).data();
  expect((slug?.blockedUntil as Timestamp).toDate().toISOString()).toBe(
    "2030-01-10T23:30:00.000Z",
  );
});

test("signing in to an unmarked account changes nothing", async () => {
  const uid = await newHost();
  const { id, doc } = await createEvent({ hostId: uid, date: "2030-06-15" });

  await expect(finishIfMarked(uid, NOW)).resolves.toBe(false);

  expect((await db.doc(paths.user(uid)).get()).data()?.deletingAt).toBe(
    undefined,
  );
  expect(await exists(paths.user(uid))).toBe(true);
  expect(await storedEvent(id)).toEqual(doc);
  await expect(auth.getUser(uid)).resolves.toBeDefined();
});

test("signing in with no users card changes nothing", async () => {
  const uid = `host-${newId()}`;
  await auth.createUser({ uid, email: `${uid}@festio.test` });

  await expect(finishIfMarked(uid, NOW)).resolves.toBe(false);

  await expect(auth.getUser(uid)).resolves.toBeDefined();
});

test("signing in to a marked account finishes the deletion, upcoming events too", async () => {
  const uid = await newHost();
  await db.doc(paths.user(uid)).update({ deletingAt: Timestamp.fromDate(NOW) });
  const past = await createEvent({ hostId: uid, date: "2029-01-09" });
  const upcoming = await createEvent({
    hostId: uid,
    date: "2030-06-15",
  });

  await expect(finishIfMarked(uid, NOW)).resolves.toBe(true);

  expect(await exists(paths.event(past.id))).toBe(false);
  expect(await exists(paths.event(upcoming.id))).toBe(false);
  expect(await exists(paths.user(uid))).toBe(false);
  expect(await loginGone(uid)).toBe(true);
});

test("a stop while finishing at sign-in is unfinished, and the mark stays", async () => {
  const uid = await newHost();
  await db.doc(paths.user(uid)).update({ deletingAt: Timestamp.fromDate(NOW) });
  const spy = vi
    .spyOn(auth, "deleteUser")
    .mockRejectedValueOnce(new Error("stopped"));
  try {
    await expect(finishIfMarked(uid, NOW)).rejects.toBeInstanceOf(
      DeletionUnfinished,
    );
  } finally {
    spy.mockRestore();
  }
  expect(
    (await db.doc(paths.user(uid)).get()).data()?.deletingAt,
  ).toBeDefined();
  /* Leaves nothing marked for the job's tests. */
  await finishAccountDeletion(uid, NOW);
});
