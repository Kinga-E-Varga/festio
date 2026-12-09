import { Timestamp } from "firebase-admin/firestore";
import { describe, expect, test, vi } from "vitest";
import { auth, db } from "@/db/admin";
import { paths } from "@/db/paths";
import type { JobStatus } from "@/db/schemas/job";
import { runCleanup } from "@/db/writes/cleanup";
import { EMPTY_COUNTS, EMPTY_SUMMARY } from "@/lib/guests";
import { loginGone, newHost } from "../helpers/hosts";
import { upload, uploaded } from "../helpers/uploads";
import { createEvent, NOW, storedEvent } from "../helpers/events";

/*
 * The nightly GDPR job: which events it clears (60 days past their date, on
 * their own clock), what it deletes, the leftover it keeps, the link blocked
 * for a year, and its status card. Written from the spec, before the code.
 * Other test files share the emulator, so only our own events are checked.
 * NOW is 2029-01-10T12:00Z: the 10th in Bucharest; 2028-11-11 + 60 days is
 * the 10th, so that date is due and the 12th is not.
 */

const DUE = "2028-11-11";
const CANCELLED_AT = Timestamp.fromDate(new Date("2029-01-05T10:00:00Z"));

async function jobStatus(): Promise<JobStatus | undefined> {
  const snap = await db.doc(paths.job("cleanup")).get();
  return snap.data() as JobStatus | undefined;
}

async function exists(path: string): Promise<boolean> {
  return (await db.doc(path).get()).exists;
}

async function addReplies(id: string, count: number): Promise<string[]> {
  const ids = Array.from({ length: count }, (_, i) => `reply-${i}`);
  await Promise.all(
    ids.map((replyId) =>
      db.doc(paths.reply(id, replyId)).set({ status: "going", people: [] }),
    ),
  );
  return ids;
}

async function replyCount(id: string): Promise<number> {
  return (await db.collection(paths.replies(id)).get()).size;
}

describe("which events are due", () => {
  test("an event 60 days past on the cutoff day is deleted", async () => {
    const { id } = await createEvent({ date: DUE });
    await runCleanup(NOW);
    expect((await storedEvent(id)).dataDeleted).toBe(true);
  });

  test("an event a day short of the cutoff is left alone", async () => {
    const { id, doc } = await createEvent({ date: "2028-11-12" });
    await runCleanup(NOW);
    expect(await storedEvent(id)).toEqual(doc);
  });

  test("in Honolulu, still the 9th, it waits; the next run takes it", async () => {
    const { id, doc } = await createEvent({
      date: DUE,
      timeZone: "Pacific/Honolulu",
    });
    // 05:00Z is 9 January, 19:00 in Honolulu.
    await runCleanup(new Date("2029-01-10T05:00:00Z"));
    expect(await storedEvent(id)).toEqual(doc);
    // 12:00Z is 10 January, 02:00 in Honolulu.
    await runCleanup(new Date("2029-01-10T12:00:00Z"));
    expect((await storedEvent(id)).dataDeleted).toBe(true);
  });

  test("in Kiritimati, already the 10th while UTC is the 9th, it is deleted", async () => {
    const { id } = await createEvent({
      date: DUE,
      timeZone: "Pacific/Kiritimati",
    });
    // 10:00Z on the 9th is 10 January, 00:00 in Kiritimati (UTC+14).
    await runCleanup(new Date("2029-01-09T10:00:00Z"));
    expect((await storedEvent(id)).dataDeleted).toBe(true);
  });

  test("a cancelled event yet to come is left alone: only the date counts", async () => {
    const { id, doc } = await createEvent({
      date: "2030-06-15",
      cancelled: { message: "Sorry", at: CANCELLED_AT },
    });
    await runCleanup(NOW);
    expect(await storedEvent(id)).toEqual(doc);
  });

  test("a card already deleted is not touched again", async () => {
    const { id, doc } = await createEvent({
      date: "2028-01-01",
      dataDeleted: true,
      visibility: "hidden",
      version: 4,
      dataVersion: 7,
    });
    await runCleanup(NOW);
    expect((await db.doc(paths.event(id)).get()).data()).toEqual(doc);
  });
});

describe("what a deletion does", () => {
  test("everything under the event goes, and its uploads, not another event's", async () => {
    const { id } = await createEvent({ date: DUE });
    await db.doc(paths.invitation(id)).set({ fields: { names: "A & B" } });
    await addReplies(id, 2);
    await db.doc(paths.guestList(id)).set({ names: [] });
    await db.doc(paths.seating(id)).set({ tables: [] });
    await upload(`events/${id}/a.webp`);
    await upload(`events/${id}x/b.webp`);

    await runCleanup(NOW);

    expect(await exists(paths.invitation(id))).toBe(false);
    expect(await replyCount(id)).toBe(0);
    expect(await exists(paths.guestList(id))).toBe(false);
    expect(await exists(paths.seating(id))).toBe(false);
    expect(await uploaded(`events/${id}/a.webp`)).toBe(false);
    expect(await uploaded(`events/${id}x/b.webp`)).toBe(true);
  });

  test("the event card becomes its leftover, keeping who came", async () => {
    const { id, doc } = await createEvent({
      date: DUE,
      visibility: "protected",
      password: "abcd",
      package: "standard",
      questions: [
        {
          id: "age",
          suggested: true,
          required: true,
          archived: false,
          answered: true,
        },
      ],
      print: { shape: "flat", tinted: true, headline: "Hi", note: "Reply" },
      counts: {
        coming: 3,
        notComing: 2,
        needsAttention: 1,
        needsAttentionNoList: 1,
        waiting: 4,
        seatingWarnings: 1,
      },
      summary: {
        ...EMPTY_SUMMARY,
        ages: { adult: 2, child: 1, baby: 0 },
      },
      cancelled: { message: "Sorry, it's off", at: CANCELLED_AT },
    });

    await runCleanup(NOW);

    const left = await storedEvent(id);
    expect(left.dataDeleted).toBe(true);
    expect(left.visibility).toBe("hidden");
    expect(left.questions).toEqual([]);
    expect(left.summary).toEqual(EMPTY_SUMMARY);
    expect(left.counts).toEqual({ ...EMPTY_COUNTS, coming: 3, notComing: 2 });
    expect(left.password).toBeUndefined();
    expect(left.print).toBeUndefined();
    expect(left.cancelled?.message).toBe("");
    expect(left.cancelled?.at.toDate()).toEqual(CANCELLED_AT.toDate());
    expect(left).toMatchObject({
      title: doc.title,
      date: DUE,
      slug: doc.slug,
      hostId: doc.hostId,
      package: "standard",
      templateId: doc.templateId,
    });
  });

  test("the link stays blocked for a year", async () => {
    const { id, doc } = await createEvent({ date: DUE });
    await runCleanup(NOW);
    const slug = (await db.doc(paths.slug(doc.slug)).get()).data();
    expect(slug?.eventId).toBe(id);
    expect((slug?.blockedUntil as Timestamp).toDate().toISOString()).toBe(
      "2030-01-10T12:00:00.000Z",
    );
  });

  test("a run stopped halfway (replies gone, card whole) is finished", async () => {
    const { id } = await createEvent({
      date: DUE,
      counts: { ...EMPTY_COUNTS, coming: 2 },
    });
    const replies = await addReplies(id, 2);
    await Promise.all(
      replies.map((replyId) => db.doc(paths.reply(id, replyId)).delete()),
    );

    await runCleanup(NOW);

    const left = await storedEvent(id);
    expect(left.dataDeleted).toBe(true);
    expect(left.visibility).toBe("hidden");
    expect(left.counts).toEqual({ ...EMPTY_COUNTS, coming: 2 });
    expect(left.summary).toEqual(EMPTY_SUMMARY);
  });
});

describe("the job's status card", () => {
  test("a clean run records its success", async () => {
    await createEvent({ date: DUE });
    const { deleted } = await runCleanup(NOW);
    expect(deleted).toBeGreaterThanOrEqual(1);

    const status = await jobStatus();
    expect(status?.lastRunAt.toDate().toISOString()).toBe(NOW.toISOString());
    expect(status?.lastSuccessAt?.toDate().toISOString()).toBe(
      NOW.toISOString(),
    );
    expect(status?.failedRuns).toBe(0);
    expect(status?.lastError).toBeUndefined();
    expect(status?.deleted).toBeGreaterThanOrEqual(1);
  });

  test("one failing event: the others are deleted, the run fails and is counted", async () => {
    const bad = await createEvent({ date: DUE });
    // Fails its schema: no valid time zone.
    await db.doc(paths.event(bad.id)).set({ ...bad.doc, timeZone: 42 });
    const good = await createEvent({ date: DUE });
    const before = await jobStatus();

    try {
      await expect(runCleanup(NOW)).rejects.toThrow();
      expect((await storedEvent(good.id)).dataDeleted).toBe(true);

      const status = await jobStatus();
      expect(status?.failedRuns).toBe((before?.failedRuns ?? 0) + 1);
      expect(status?.lastSuccessAt?.toDate().getTime()).toBe(
        before?.lastSuccessAt?.toDate().getTime(),
      );
      expect(status?.lastError).toContain(bad.id);
    } finally {
      await db.doc(paths.event(bad.id)).delete();
    }
  });

  test("the next clean run resets the failures", async () => {
    /* Failed nights before it, whatever ran first. */
    await db
      .doc(paths.job("cleanup"))
      .set({ ...(await jobStatus()), failedRuns: 2, lastError: "x: earlier" });
    await expect(runCleanup(NOW)).resolves.toBeDefined();
    const status = await jobStatus();
    expect(status?.failedRuns).toBe(0);
    expect(status?.lastError).toBeUndefined();
  });
});

describe("accounts left marked for deletion", () => {
  test("the job finishes an account left marked", async () => {
    const uid = await newHost({ marked: true });
    const { id } = await createEvent({ hostId: uid, date: "2029-01-09" });

    const { accountsDeleted } = await runCleanup(NOW);

    expect(await exists(paths.user(uid))).toBe(false);
    expect(await exists(paths.event(id))).toBe(false);
    expect(await loginGone(uid)).toBe(true);
    expect(accountsDeleted).toBeGreaterThanOrEqual(1);
    expect((await jobStatus())?.accountsDeleted).toBeGreaterThanOrEqual(1);
  });

  test("the job leaves unmarked accounts alone", async () => {
    const uid = await newHost();
    await runCleanup(NOW);
    expect(await exists(paths.user(uid))).toBe(true);
    await expect(auth.getUser(uid)).resolves.toBeDefined();
  });

  test("one account failing doesn't stop the others", async () => {
    const hosts = [
      await newHost({ marked: true }),
      await newHost({ marked: true }),
    ];
    const before = await jobStatus();
    /* The first of these two logins to be deleted fails, once; any other goes through. */
    const original = auth.deleteUser.bind(auth);
    let failed: string | undefined;
    const spy = vi.spyOn(auth, "deleteUser").mockImplementation(async (uid) => {
      if (!failed && hosts.includes(uid)) {
        failed = uid;
        throw new Error("stopped");
      }
      return original(uid);
    });
    try {
      await expect(runCleanup(NOW)).rejects.toThrow();
    } finally {
      spy.mockRestore();
    }

    const bad = failed as string;
    const good = hosts.find((uid) => uid !== bad) as string;
    expect(await exists(paths.user(good))).toBe(false);
    expect(await loginGone(good)).toBe(true);
    const card = (await db.doc(paths.user(bad)).get()).data();
    expect(card?.deletingAt).toBeDefined();
    await expect(auth.getUser(bad)).resolves.toBeDefined();
    const status = await jobStatus();
    expect(status?.failedRuns).toBe((before?.failedRuns ?? 0) + 1);
    expect(status?.lastError?.startsWith(bad)).toBe(true);

    await expect(runCleanup(NOW)).resolves.toBeDefined();
    expect(await exists(paths.user(bad))).toBe(false);
    expect(await loginGone(bad)).toBe(true);
  });

  test("a failed account query still clears the events", async () => {
    // 2028-10-01 + 60 days is 2028-11-30: well before the 10th of January.
    const { id } = await createEvent({
      date: "2028-10-01",
      timeZone: "Europe/Bucharest",
    });
    const before = await jobStatus();
    const original = db.collection.bind(db);
    const spy = vi.spyOn(db, "collection").mockImplementation((path) => {
      if (path === "users") throw new Error("query down");
      return original(path);
    });
    try {
      await expect(runCleanup(NOW)).rejects.toThrow();
    } finally {
      spy.mockRestore();
    }

    expect((await storedEvent(id)).dataDeleted).toBe(true);
    const status = await jobStatus();
    expect(status?.failedRuns).toBe((before?.failedRuns ?? 0) + 1);
    expect(status?.lastError?.startsWith("the account query")).toBe(true);
  });
});
