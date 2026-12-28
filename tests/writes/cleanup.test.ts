import { randomUUID } from "node:crypto";
import { Timestamp } from "firebase-admin/firestore";
import { describe, expect, test, vi } from "vitest";
import { auth, db } from "@/db/admin";
import { paths } from "@/db/paths";
import type { JobStatus } from "@/db/schemas/job";
import { clearEvent, runCleanup } from "@/db/writes/cleanup";
import { deleteOwnEventData } from "@/db/writes/delete-event";
import { writeReopen } from "@/db/writes/event";
import { GUEST_DATA_RETENTION_DAYS, SLUG_BLOCK_DAYS } from "@/lib/config";
import { DAY_MS } from "@/lib/event";
import { EMPTY_COUNTS, EMPTY_SUMMARY } from "@/lib/guests";
import { loginGone, newHost } from "../helpers/hosts";
import { upload, uploaded } from "../helpers/uploads";
import { createEvent, NOW, storedEvent, TEST_HOST } from "../helpers/events";

/*
 * The nightly GDPR job: which events it closes (60 days past their date, on
 * their own clock), what it deletes first if the host hasn't (the guest data:
 * replies, guest list, seating chart), what closing does (the card stripped
 * to the keepsake, the link blocked for a year, `closedAt`), what it keeps
 * (the invitation, its photos, questions and print settings, as the host's
 * keepsake), and its status card. Written from the spec, before the code.
 * Other test files share the emulator, so only our own events are checked.
 * NOW is 2029-01-10T12:00Z: the 10th in Bucharest; 2028-11-11 + 60 days is
 * the 10th, so that date is due and the 12th is not.
 */

const DUE = "2028-11-11";
const FROZEN_AT = Timestamp.fromDate(new Date("2029-01-05T10:00:00Z"));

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

/** The card as stored, unparsed: fields its schema may not know yet too. */
async function rawEvent(id: string) {
  return (await db.doc(paths.event(id)).get()).data() ?? {};
}

interface Entry {
  kind: string;
  at: string;
  by: string;
  coming?: number;
  notComing?: number;
}

/** The card's history, each moment as an ISO string. */
async function historyOf(id: string): Promise<Entry[]> {
  const history = ((await rawEvent(id)).history ?? []) as (Omit<Entry, "at"> & {
    at: Timestamp;
  })[];
  return history.map(({ at, ...entry }) => ({
    ...entry,
    at: at.toDate().toISOString(),
  }));
}

/** When the event was closed, as an ISO string; null while open (stored as null), undefined if missing. */
async function closedOn(id: string): Promise<string | null | undefined> {
  const closedAt = (await rawEvent(id)).closedAt as
    Timestamp | null | undefined;
  return closedAt ? closedAt.toDate().toISOString() : closedAt;
}

/** NOW plus SLUG_BLOCK_DAYS whole days. */
const BLOCKED_UNTIL = new Date(
  NOW.getTime() + SLUG_BLOCK_DAYS * DAY_MS,
).toISOString();

/** GUEST_DATA_RETENTION_DAYS + 1 days before the 10th: a day past due. */
const PAST_DUE = new Date(Date.UTC(2029, 0, 10 - GUEST_DATA_RETENTION_DAYS - 1))
  .toISOString()
  .slice(0, 10);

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

  test("a frozen event, its freeze 5 days ago and its date ahead, is left alone", async () => {
    const { id, doc } = await createEvent({
      date: "2030-06-15",
      frozen: { message: "Sorry", at: FROZEN_AT },
    });
    await runCleanup(NOW);
    expect(await storedEvent(id)).toEqual(doc);
  });

  test("a closed card is not touched again", async () => {
    const { id } = await createEvent({
      date: "2028-01-01",
      dataDeleted: true,
      visibility: "hidden",
      version: 4,
      dataVersion: 7,
    });
    await db
      .doc(paths.event(id))
      .update({ closedAt: Timestamp.fromDate(new Date("2028-03-01")) });
    const before = await rawEvent(id);
    await runCleanup(NOW);
    expect(await rawEvent(id)).toEqual(before);
  });
});

describe("what a deletion does", () => {
  test("the guest data goes: replies, guest list, seating chart", async () => {
    const { id } = await createEvent({ date: DUE });
    await addReplies(id, 2);
    await db.doc(paths.guestList(id)).set({ names: [] });
    await db.doc(paths.seating(id)).set({ tables: [] });

    await runCleanup(NOW);

    expect(await replyCount(id)).toBe(0);
    expect(await exists(paths.guestList(id))).toBe(false);
    expect(await exists(paths.seating(id))).toBe(false);
  });

  test("the nightly job keeps the invitation and its photos", async () => {
    const { id } = await createEvent({ date: PAST_DUE });
    await db.doc(paths.invitation(id)).set({ fields: { names: "A & B" } });
    await upload(`events/${id}/a.webp`);
    await addReplies(id, 2);

    await runCleanup(NOW);

    expect(await exists(paths.invitation(id))).toBe(true);
    expect(await uploaded(`events/${id}/a.webp`)).toBe(true);
    expect(await replyCount(id)).toBe(0);
    const left = await storedEvent(id);
    expect(left.dataDeleted).toBe(true);
    expect(left.invitationKept).toBe(true);
    expect(left.dataDeletedAt?.toDate()).toEqual(NOW);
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
      concertina: {
        tinted: true,
        second: "text",
        third: "location",
        last: "reply",
        text: "Hi",
        times: [{ place: "Party\nHall", time: "18:00" }],
        noteTexts: [{ title: "Books", body: "" }],
        noteColors: true,
        hiddenEvents: ["2027-06-05\n15:00\nCake"],
        scheduleTitle: "The day",
        replyTitle: "Coming?",
      },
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
    });

    await runCleanup(NOW);

    const left = await storedEvent(id);
    expect(left.dataDeleted).toBe(true);
    expect(left.visibility).toBe("hidden");
    expect(left.questions).toEqual(doc.questions);
    expect(left.summary).toEqual(EMPTY_SUMMARY);
    expect(left.counts).toEqual(EMPTY_COUNTS);
    expect((await historyOf(id)).at(-1)).toEqual({
      kind: "dataDeleted",
      by: "festio",
      at: NOW.toISOString(),
      coming: 3,
      notComing: 2,
    });
    expect(left.password).toBeUndefined();
    expect(left.print).toEqual(doc.print);
    expect(left.concertina).toEqual(doc.concertina);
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
      BLOCKED_UNTIL,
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
    expect(left.counts).toEqual(EMPTY_COUNTS);
    expect(left.summary).toEqual(EMPTY_SUMMARY);
    expect((await historyOf(id)).at(-1)).toMatchObject({
      kind: "dataDeleted",
      coming: 2,
      notComing: 0,
    });
  });

  test("closing removes a photo the kept invitation no longer uses, its own stays", async () => {
    const { id } = await createEvent({ date: DUE });
    const used = `events/${id}/${randomUUID()}`;
    const unused = `events/${id}/${randomUUID()}`;
    await db.doc(paths.invitation(id)).set({
      kind: "simple",
      values: { photo: used },
      envelope: true,
      version: 1,
    });
    await upload(used);
    await upload(unused);
    await runCleanup(NOW);
    expect(await uploaded(used)).toBe(true);
    /* Uploaded just now: the editors' grace period doesn't hold once the event takes no saves. */
    expect(await uploaded(unused)).toBe(false);
  });

  test("closing drops the other type's kept card and its photos", async () => {
    const { id } = await createEvent({ date: DUE });
    const shown = `events/${id}/${randomUUID()}`;
    const kept = `events/${id}/${randomUUID()}`;
    await db.doc(paths.invitation(id)).set({
      kind: "simple",
      values: { photo: shown },
      envelope: true,
      version: 1,
      kept: {
        templateId: "olive-garden",
        card: {
          kind: "modular",
          palette: "p",
          fontPair: "f",
          pattern: null,
          corners: "c",
          envelope: true,
          sections: [],
          values: { cover: { photo: kept } },
        },
      },
    });
    await upload(shown);
    await upload(kept);
    await runCleanup(NOW);
    expect(await uploaded(shown)).toBe(true);
    expect(await uploaded(kept)).toBe(false);
    expect(
      (await db.doc(paths.invitation(id)).get()).data()?.kept,
    ).toBeUndefined();
  });

  test("closing an event whose invitation was never saved keeps nothing", async () => {
    const { id } = await createEvent({ date: DUE });
    const photo = `events/${id}/${randomUUID()}`;
    await upload(photo);
    await runCleanup(NOW);
    expect((await storedEvent(id)).invitationKept).toBe(false);
    expect(await uploaded(photo)).toBe(false);
  });
});

describe("closing", () => {
  test("the nightly job deletes and closes", async () => {
    const { id, doc } = await createEvent({
      date: PAST_DUE,
      counts: { ...EMPTY_COUNTS, coming: 4, notComing: 1 },
    });
    await db.doc(paths.slug(doc.slug)).set({ eventId: id });
    await addReplies(id, 2);
    await db.doc(paths.guestList(id)).set({ names: [] });

    await runCleanup(NOW);

    expect(await replyCount(id)).toBe(0);
    expect(await exists(paths.guestList(id))).toBe(false);
    const left = await storedEvent(id);
    expect(left.dataDeleted).toBe(true);
    expect(left.dataDeletedAt?.toDate()).toEqual(NOW);
    expect(await closedOn(id)).toBe(NOW.toISOString());
    const slug = (await db.doc(paths.slug(doc.slug)).get()).data();
    expect(slug?.eventId).toBe(id);
    expect((slug?.blockedUntil as Timestamp).toDate().toISOString()).toBe(
      BLOCKED_UNTIL,
    );
    expect((await historyOf(id)).at(-1)).toEqual({
      kind: "dataDeleted",
      by: "festio",
      at: NOW.toISOString(),
      coming: 4,
      notComing: 1,
    });
  });

  test("the nightly job closes an event whose data the host deleted", async () => {
    const { id, doc } = await createEvent({
      date: DUE,
      counts: { ...EMPTY_COUNTS, coming: 2, notComing: 3 },
    });
    await db.doc(paths.slug(doc.slug)).set({ eventId: id });
    await addReplies(id, 1);
    const earlier = new Date("2028-12-01T12:00:00Z");
    await deleteOwnEventData(TEST_HOST, id, earlier);

    await runCleanup(NOW);

    expect(await closedOn(id)).toBe(NOW.toISOString());
    const slug = (await db.doc(paths.slug(doc.slug)).get()).data();
    expect((slug?.blockedUntil as Timestamp).toDate().toISOString()).toBe(
      BLOCKED_UNTIL,
    );
    const deletions = (await historyOf(id)).filter(
      ({ kind }) => kind === "dataDeleted",
    );
    expect(deletions).toEqual([
      {
        kind: "dataDeleted",
        by: "host",
        at: earlier.toISOString(),
        coming: 2,
        notComing: 3,
      },
    ]);
    expect((await storedEvent(id)).dataDeletedAt?.toDate()).toEqual(earlier);
  });

  test("an event before its retention days is not closed, even with its data deleted", async () => {
    const { id, doc } = await createEvent({
      date: "2028-11-12",
      visibility: "public",
    });
    await db.doc(paths.slug(doc.slug)).set({ eventId: id });
    await deleteOwnEventData(TEST_HOST, id, NOW);
    const before = await rawEvent(id);

    await runCleanup(NOW);

    expect(await rawEvent(id)).toEqual(before);
    expect(await closedOn(id)).toBeNull();
    expect((await db.doc(paths.slug(doc.slug)).get()).data()).toEqual({
      eventId: id,
    });
  });

  test("a closed event is not closed again", async () => {
    const { id, doc } = await createEvent({ date: DUE });
    await runCleanup(NOW);
    const card = await rawEvent(id);
    const slug = (await db.doc(paths.slug(doc.slug)).get()).data();
    expect(await closedOn(id)).toBe(NOW.toISOString());

    await runCleanup(new Date(NOW.getTime() + DAY_MS));

    expect(await rawEvent(id)).toEqual(card);
    expect((await db.doc(paths.slug(doc.slug)).get()).data()).toEqual(slug);
  });
});

/*
 * Frozen events: never closed. Their guest data alone goes at the earlier of
 * the freeze's day + 60 and the date + 60, each on the event's own clock.
 * NOW is the 10th of January in Bucharest; 2029-01-10 - 60 days is
 * 2028-11-11, so a freeze that day is due and one on the 12th is not.
 */

/** A moment at 10:00Z (noon in Bucharest) on the day `days` before 2029-01-10. */
function daysBeforeNow(days: number): Timestamp {
  return Timestamp.fromDate(new Date(Date.UTC(2029, 0, 10 - days, 10)));
}

/** 2028-11-11T10:00Z: 12:00 on the 11th in Bucharest, due on the 10th. */
const FREEZE_DUE = daysBeforeNow(GUEST_DATA_RETENTION_DAYS);
/** 2028-11-12T10:00Z: the 12th in Bucharest, due only on the 11th. */
const FREEZE_NOT_DUE = daysBeforeNow(GUEST_DATA_RETENTION_DAYS - 1);

async function slugCard(slug: string) {
  return (await db.doc(paths.slug(slug)).get()).data();
}

describe("frozen events", () => {
  test("frozen 60 days ago, its date ahead: the guest data goes, it stays open", async () => {
    const { id, doc } = await createEvent({
      date: "2030-06-15",
      counts: { ...EMPTY_COUNTS, coming: 3, notComing: 2 },
      frozen: { message: "Postponed, more soon", at: FREEZE_DUE },
    });
    await db.doc(paths.slug(doc.slug)).set({ eventId: id });
    await addReplies(id, 2);
    await db.doc(paths.guestList(id)).set({ names: [] });
    await db.doc(paths.seating(id)).set({ tables: [] });
    await db.doc(paths.invitation(id)).set({ fields: { names: "A & B" } });
    await upload(`events/${id}/a.webp`);

    await runCleanup(NOW);

    expect(await replyCount(id)).toBe(0);
    expect(await exists(paths.guestList(id))).toBe(false);
    expect(await exists(paths.seating(id))).toBe(false);
    expect(await exists(paths.invitation(id))).toBe(true);
    expect(await uploaded(`events/${id}/a.webp`)).toBe(true);
    const left = await storedEvent(id);
    expect(left.dataDeleted).toBe(true);
    expect(left.dataDeletedAt?.toDate()).toEqual(NOW);
    expect(left.counts).toEqual(EMPTY_COUNTS);
    expect(left.summary).toEqual(EMPTY_SUMMARY);
    expect((await historyOf(id)).at(-1)).toEqual({
      kind: "dataDeleted",
      by: "festio",
      at: NOW.toISOString(),
      coming: 3,
      notComing: 2,
    });
    // Not closed: no keepsake, the card whole, the link its own.
    expect(await closedOn(id)).toBeNull();
    expect(left.frozen?.message).toBe("Postponed, more soon");
    expect(left.frozen?.at.toDate()).toEqual(FREEZE_DUE.toDate());
    expect(left).toMatchObject({
      title: doc.title,
      date: "2030-06-15",
      slug: doc.slug,
      visibility: "public",
    });
    expect(await slugCard(doc.slug)).toEqual({ eventId: id });
  });

  test("frozen 59 days ago, its date ahead: nothing happens", async () => {
    const { id, doc } = await createEvent({
      date: "2030-06-15",
      counts: { ...EMPTY_COUNTS, coming: 2 },
      frozen: { message: "Postponed", at: FREEZE_NOT_DUE },
    });
    await db.doc(paths.slug(doc.slug)).set({ eventId: id });
    await addReplies(id, 2);
    const before = await rawEvent(id);

    await runCleanup(NOW);

    expect(await rawEvent(id)).toEqual(before);
    expect(await replyCount(id)).toBe(2);
    expect(await slugCard(doc.slug)).toEqual({ eventId: id });
  });

  test("frozen 5 days ago, its date 60 days past: only the freeze counts, nothing happens yet", async () => {
    // Confirmed 2026-12-16: a frozen event's guest data goes 60 days after its
    // freeze, never by its date. FROZEN_AT is 2029-01-05, due 2029-03-06.
    const { id, doc } = await createEvent({
      date: DUE,
      counts: { ...EMPTY_COUNTS, coming: 1, notComing: 4 },
      frozen: { message: "Off for now", at: FROZEN_AT },
    });
    await db.doc(paths.slug(doc.slug)).set({ eventId: id });
    await addReplies(id, 2);
    const before = await rawEvent(id);

    await runCleanup(NOW);

    expect(await replyCount(id)).toBe(2);
    expect(await rawEvent(id)).toEqual(before);
    expect(await closedOn(id)).toBeNull();
    expect(await slugCard(doc.slug)).toEqual({ eventId: id });
  });

  test("a frozen event due, run on two nights: one deletion, never closed", async () => {
    const { id, doc } = await createEvent({
      date: "2030-06-15",
      counts: { ...EMPTY_COUNTS, coming: 2, notComing: 1 },
      frozen: { message: "Postponed", at: FREEZE_DUE },
    });
    await db.doc(paths.slug(doc.slug)).set({ eventId: id });
    await addReplies(id, 1);

    await runCleanup(NOW);
    const after = await rawEvent(id);
    await runCleanup(new Date(NOW.getTime() + DAY_MS));

    expect(await rawEvent(id)).toEqual(after);
    expect(await closedOn(id)).toBeNull();
    const deletions = (await historyOf(id)).filter(
      ({ kind }) => kind === "dataDeleted",
    );
    expect(deletions).toEqual([
      {
        kind: "dataDeleted",
        by: "festio",
        at: NOW.toISOString(),
        coming: 2,
        notComing: 1,
      },
    ]);
    expect(await slugCard(doc.slug)).toEqual({ eventId: id });
  });

  test("a frozen event whose host deleted its data is left alone", async () => {
    const earlier = Timestamp.fromDate(new Date("2028-12-01T12:00:00Z"));
    const { id, doc } = await createEvent({
      date: DUE,
      frozen: { message: "Postponed", at: FREEZE_DUE },
      dataDeleted: true,
      dataDeletedAt: earlier,
      history: [
        { kind: "frozen", at: FREEZE_DUE, by: "host" },
        {
          kind: "dataDeleted",
          at: earlier,
          by: "host",
          coming: 2,
          notComing: 3,
        },
      ],
    });
    await db.doc(paths.slug(doc.slug)).set({ eventId: id });
    const before = await rawEvent(id);

    await runCleanup(NOW);

    expect(await rawEvent(id)).toEqual(before);
    expect(await closedOn(id)).toBeNull();
    expect(await slugCard(doc.slug)).toEqual({ eventId: id });
  });

  test("reopened, an old freeze in its history, its date ahead: left alone", async () => {
    // The old freeze (2028-06-01) is long past 60 days, but only `frozen` counts.
    const { id, doc } = await createEvent({
      date: "2030-06-15",
      history: [
        {
          kind: "frozen",
          at: Timestamp.fromDate(new Date("2028-06-01T10:00:00Z")),
          by: "host",
        },
        {
          kind: "reopened",
          at: Timestamp.fromDate(new Date("2028-07-01T10:00:00Z")),
          by: "host",
        },
      ],
    });
    await db.doc(paths.slug(doc.slug)).set({ eventId: id });
    await addReplies(id, 2);
    const before = await rawEvent(id);

    await runCleanup(NOW);

    expect(await rawEvent(id)).toEqual(before);
    expect(await replyCount(id)).toBe(2);
    expect(await slugCard(doc.slug)).toEqual({ eventId: id });
  });

  test("reopened, its date 60 days past: closed as any event", async () => {
    const { id, doc } = await createEvent({
      date: DUE,
      history: [
        {
          kind: "frozen",
          at: Timestamp.fromDate(new Date("2028-06-01T10:00:00Z")),
          by: "host",
        },
        {
          kind: "reopened",
          at: Timestamp.fromDate(new Date("2028-07-01T10:00:00Z")),
          by: "host",
        },
      ],
    });
    await db.doc(paths.slug(doc.slug)).set({ eventId: id });

    await runCleanup(NOW);

    expect((await storedEvent(id)).dataDeleted).toBe(true);
    expect(await closedOn(id)).toBe(NOW.toISOString());
    expect(
      ((await slugCard(doc.slug))?.blockedUntil as Timestamp)
        .toDate()
        .toISOString(),
    ).toBe(BLOCKED_UNTIL);
  });

  test("the freeze's day is the event's own: a late-night freeze in UTC is the next day in Bucharest", async () => {
    // 2028-11-10T23:30Z is 01:30 on the 11th in Bucharest (UTC+2): due on
    // 2028-11-11 + 60 days = 2029-01-10 there, not on the 9th (as UTC's 10th would be).
    const { id } = await createEvent({
      date: "2030-06-15",
      timeZone: "Europe/Bucharest",
      frozen: {
        message: "Postponed",
        at: Timestamp.fromDate(new Date("2028-11-10T23:30:00Z")),
      },
    });
    await addReplies(id, 1);
    const before = await rawEvent(id);

    // 12:00Z on the 9th is the 9th in Bucharest: a day short.
    await runCleanup(new Date("2029-01-09T12:00:00Z"));
    expect(await rawEvent(id)).toEqual(before);
    expect(await replyCount(id)).toBe(1);

    // NOW is the 10th in Bucharest: due.
    await runCleanup(NOW);
    expect(await replyCount(id)).toBe(0);
    expect((await storedEvent(id)).dataDeleted).toBe(true);
    expect(await closedOn(id)).toBeNull();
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

/*
 * One event's step, judged again on its card as it is when its turn comes:
 * the host may have changed it since the night's query. FREEZE_DUE and DUE
 * are due at NOW (see above); 2028-11-12 is a day short.
 */
describe("an event that changed after the night's query", () => {
  test("a frozen event reopened since the query keeps its guest data", async () => {
    const { id, doc } = await createEvent({
      date: "2030-06-15",
      counts: { ...EMPTY_COUNTS, coming: 2 },
      frozen: { message: "Postponed", at: FREEZE_DUE },
    });
    await db.doc(paths.slug(doc.slug)).set({ eventId: id });
    await addReplies(id, 2);
    await db.doc(paths.guestList(id)).set({ names: [] });
    await db.doc(paths.seating(id)).set({ tables: [] });
    // The host reopens on the night itself, with a new date still ahead.
    await writeReopen(TEST_HOST, id, NOW, { date: "2030-09-01" });

    expect(await clearEvent(id, "guestData", NOW)).toBe(false);

    expect(await replyCount(id)).toBe(2);
    expect(await exists(paths.guestList(id))).toBe(true);
    expect(await exists(paths.seating(id))).toBe(true);
    const left = await storedEvent(id);
    expect(left.dataDeleted).toBe(false);
    expect(left.frozen).toBeNull();
    expect(left.date).toBe("2030-09-01");
    expect(
      (await historyOf(id)).filter(({ kind }) => kind === "dataDeleted"),
    ).toEqual([]);
    expect(await closedOn(id)).toBeNull();
    expect(await slugCard(doc.slug)).toEqual({ eventId: id });
  });

  test("a frozen event still due has its guest data deleted, and stays open", async () => {
    const { id, doc } = await createEvent({
      date: "2030-06-15",
      counts: { ...EMPTY_COUNTS, coming: 3, notComing: 1 },
      frozen: { message: "Postponed", at: FREEZE_DUE },
    });
    await db.doc(paths.slug(doc.slug)).set({ eventId: id });
    await addReplies(id, 2);
    await db.doc(paths.guestList(id)).set({ names: [] });
    await db.doc(paths.seating(id)).set({ tables: [] });

    expect(await clearEvent(id, "guestData", NOW)).toBe(true);

    expect(await replyCount(id)).toBe(0);
    expect(await exists(paths.guestList(id))).toBe(false);
    expect(await exists(paths.seating(id))).toBe(false);
    const left = await storedEvent(id);
    expect(left.dataDeleted).toBe(true);
    expect(left.dataDeletedAt?.toDate()).toEqual(NOW);
    expect(left.frozen?.message).toBe("Postponed");
    expect((await historyOf(id)).at(-1)).toEqual({
      kind: "dataDeleted",
      by: "festio",
      at: NOW.toISOString(),
      coming: 3,
      notComing: 1,
    });
    expect(await closedOn(id)).toBeNull();
    expect(await slugCard(doc.slug)).toEqual({ eventId: id });
  });

  test("a frozen event whose host deleted its data since: nothing more", async () => {
    const earlier = Timestamp.fromDate(new Date("2028-12-01T12:00:00Z"));
    const { id, doc } = await createEvent({
      date: "2030-06-15",
      frozen: { message: "Postponed", at: FREEZE_DUE },
      dataDeleted: true,
      dataDeletedAt: earlier,
      history: [
        { kind: "frozen", at: FREEZE_DUE, by: "host" },
        {
          kind: "dataDeleted",
          at: earlier,
          by: "host",
          coming: 2,
          notComing: 3,
        },
      ],
    });
    await db.doc(paths.slug(doc.slug)).set({ eventId: id });
    const before = await rawEvent(id);

    expect(await clearEvent(id, "guestData", NOW)).toBe(false);

    expect(await rawEvent(id)).toEqual(before);
    expect(
      (await historyOf(id)).filter(({ kind }) => kind === "dataDeleted"),
    ).toEqual([
      {
        kind: "dataDeleted",
        by: "host",
        at: earlier.toDate().toISOString(),
        coming: 2,
        notComing: 3,
      },
    ]);
    expect(await slugCard(doc.slug)).toEqual({ eventId: id });
  });

  test("close on an event not yet due does nothing", async () => {
    // 2028-11-12 + 60 days is 2029-01-11: a day after NOW's 10th in Bucharest.
    const { id, doc } = await createEvent({ date: "2028-11-12" });
    await db.doc(paths.slug(doc.slug)).set({ eventId: id });
    await addReplies(id, 2);
    const before = await rawEvent(id);

    expect(await clearEvent(id, "close", NOW)).toBe(false);

    expect(await rawEvent(id)).toEqual(before);
    expect(await replyCount(id)).toBe(2);
    expect(await closedOn(id)).toBeNull();
    expect(await slugCard(doc.slug)).toEqual({ eventId: id });
  });

  test("close on an event frozen since the query does nothing", async () => {
    // Due by its date (DUE), but a frozen event is never closed.
    const { id, doc } = await createEvent({
      date: DUE,
      frozen: { message: "Postponed", at: FROZEN_AT },
    });
    await db.doc(paths.slug(doc.slug)).set({ eventId: id });
    await addReplies(id, 1);
    const before = await rawEvent(id);

    expect(await clearEvent(id, "close", NOW)).toBe(false);

    expect(await rawEvent(id)).toEqual(before);
    expect(await replyCount(id)).toBe(1);
    expect(await slugCard(doc.slug)).toEqual({ eventId: id });
  });

  test("close on a card that is gone does nothing", async () => {
    const { id } = await createEvent({ date: DUE });
    await db.doc(paths.event(id)).delete();

    expect(await clearEvent(id, "close", NOW)).toBe(false);
    expect(await exists(paths.event(id))).toBe(false);
  });

  test("close on an event still due closes it", async () => {
    const { id, doc } = await createEvent({
      date: DUE,
      counts: { ...EMPTY_COUNTS, coming: 4, notComing: 1 },
    });
    await db.doc(paths.slug(doc.slug)).set({ eventId: id });
    await addReplies(id, 2);
    await db.doc(paths.guestList(id)).set({ names: [] });

    expect(await clearEvent(id, "close", NOW)).toBe(true);

    expect(await replyCount(id)).toBe(0);
    expect(await exists(paths.guestList(id))).toBe(false);
    const left = await storedEvent(id);
    expect(left.dataDeleted).toBe(true);
    expect(left.visibility).toBe("hidden");
    expect(await closedOn(id)).toBe(NOW.toISOString());
    expect(
      ((await slugCard(doc.slug))?.blockedUntil as Timestamp)
        .toDate()
        .toISOString(),
    ).toBe(BLOCKED_UNTIL);
    expect((await historyOf(id)).at(-1)).toEqual({
      kind: "dataDeleted",
      by: "festio",
      at: NOW.toISOString(),
      coming: 4,
      notComing: 1,
    });
  });

  test("close on an event already closed does nothing", async () => {
    const { id, doc } = await createEvent({ date: DUE });
    await db.doc(paths.slug(doc.slug)).set({ eventId: id });
    expect(await clearEvent(id, "close", NOW)).toBe(true);
    const card = await rawEvent(id);
    const slug = await slugCard(doc.slug);

    expect(
      await clearEvent(id, "close", new Date(NOW.getTime() + DAY_MS)),
    ).toBe(false);

    expect(await rawEvent(id)).toEqual(card);
    expect(await slugCard(doc.slug)).toEqual(slug);
  });
});
