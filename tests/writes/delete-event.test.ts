import { randomUUID } from "node:crypto";
import { Timestamp } from "firebase-admin/firestore";
import { describe, expect, test, vi } from "vitest";
import { db } from "@/db/admin";
import { paths } from "@/db/paths";
import { eventSettingsSchema } from "@/db/schemas/event";
import { writeEventSettings } from "@/db/writes/event";
import {
  deleteGuestData,
  deleteOwnEventData,
  deleteOwnEvent,
} from "@/db/writes/delete-event";
import { EMPTY_COUNTS, EMPTY_SUMMARY } from "@/lib/guests";
import {
  CONFIRMED,
  createEvent,
  NOW,
  refusedWith,
  storedEvent,
  TEST_HOST,
} from "../helpers/events";
import { upload, uploaded } from "../helpers/uploads";

/*
 * The host's Delete guest data: only an event of theirs whose day has passed,
 * or a frozen one, any time.
 * Only the guest data goes (replies, guest list, seating chart); nothing else
 * on the event changes: its link, visibility, password, freeze message,
 * invitation, photos, questions and print settings stay, and it stays open
 * for saves. Closing (the link blocked, the card stripped to the keepsake) is
 * the nightly job's alone, see cleanup.test.ts. Written from the spec, before
 * the code. NOW is the 10th in Bucharest.
 */

const FROZEN_AT = Timestamp.fromDate(new Date("2029-01-05T10:00:00Z"));

const DIET = {
  id: "diet",
  suggested: true,
  required: true,
  archived: false,
  answered: false,
} as const;
const PRINT = {
  shape: "flat",
  tinted: true,
  headline: "Hi",
  note: "Reply",
} as const;
const COUNTS = {
  coming: 3,
  notComing: 2,
  needsAttention: 1,
  needsAttentionNoList: 1,
  waiting: 4,
  seatingWarnings: 1,
};
const SUMMARY = { ...EMPTY_SUMMARY, ages: { adult: 2, child: 1, baby: 0 } };

async function exists(path: string): Promise<boolean> {
  return (await db.doc(path).get()).exists;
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

/** The link's card as stored. */
async function slugCard(slug: string) {
  return (await db.doc(paths.slug(slug)).get()).data();
}

test("an event yet to come, not frozen, can't be deleted", async () => {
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

test("Delete guest data on a frozen event whose day has passed keeps the event as it is", async () => {
  const { id, doc } = await createEvent({
    date: "2029-01-09",
    visibility: "protected",
    password: "abcd",
    questions: [DIET],
    print: PRINT,
    counts: COUNTS,
    summary: SUMMARY,
    frozen: { message: "Sorry", at: FROZEN_AT },
  });
  await db.doc(paths.slug(doc.slug)).set({ eventId: id });
  await db.doc(paths.invitation(id)).set({ fields: { names: "A & B" } });
  await db.doc(paths.reply(id, "r1")).set({ status: "going", people: [] });
  await db.doc(paths.guestList(id)).set({ names: [] });
  await db.doc(paths.seating(id)).set({ tables: [] });
  const photo = `events/${id}/${randomUUID()}`;
  await upload(photo);

  await deleteOwnEventData(TEST_HOST, id, NOW);

  expect(await exists(paths.reply(id, "r1"))).toBe(false);
  expect(await exists(paths.guestList(id))).toBe(false);
  expect(await exists(paths.seating(id))).toBe(false);
  expect(await exists(paths.invitation(id))).toBe(true);
  /* Not used by the invitation, but the editor is still open: it stays. */
  expect(await uploaded(photo)).toBe(true);

  const left = await storedEvent(id);
  expect(left).toMatchObject({
    slug: doc.slug,
    visibility: "protected",
    password: "abcd",
    questions: [DIET],
    print: PRINT,
    title: doc.title,
    date: "2029-01-09",
    templateId: doc.templateId,
    invitationVersion: doc.invitationVersion,
    dataDeleted: true,
  });
  expect(left.frozen?.message).toBe("Sorry");
  expect(left.frozen?.at.toDate()).toEqual(FROZEN_AT.toDate());
  expect(left.dataDeletedAt?.toDate()).toEqual(NOW);
  expect(left.counts).toEqual(EMPTY_COUNTS);
  expect(left.summary).toEqual(EMPTY_SUMMARY);
  expect((await rawEvent(id)).closedAt).toBeNull();
  expect(await slugCard(doc.slug)).toEqual({ eventId: id });
  expect((await historyOf(id)).at(-1)).toMatchObject({
    kind: "dataDeleted",
    by: "host",
    at: NOW.toISOString(),
  });
});

test("a frozen event's guest data can be deleted any time, far ahead too", async () => {
  const { id } = await createEvent({
    date: "2030-06-15",
    counts: COUNTS,
    frozen: { message: "Sorry", at: FROZEN_AT },
  });
  await db.doc(paths.reply(id, "r1")).set({ status: "going", people: [] });
  await db.doc(paths.guestList(id)).set({ names: [] });

  expect(await refusedWith(deleteOwnEventData(TEST_HOST, id, NOW))).toBe("ok");
  expect(await exists(paths.reply(id, "r1"))).toBe(false);
  expect(await exists(paths.guestList(id))).toBe(false);
  const stored = await storedEvent(id);
  expect(stored.dataDeleted).toBe(true);
  expect(stored.frozen?.message).toBe("Sorry");
});

test("Delete guest data on a past event leaves it at its link", async () => {
  const { id, doc } = await createEvent({
    date: "2029-01-09",
    visibility: "protected",
    password: "abcd",
  });
  await db.doc(paths.slug(doc.slug)).set({ eventId: id });
  await db.doc(paths.reply(id, "r1")).set({ status: "going", people: [] });

  await deleteOwnEventData(TEST_HOST, id, NOW);

  expect(await exists(paths.reply(id, "r1"))).toBe(false);
  expect(await slugCard(doc.slug)).toEqual({ eventId: id });
  const left = await storedEvent(id);
  expect(left.dataDeleted).toBe(true);
  expect(left.slug).toBe(doc.slug);
  expect(left.visibility).toBe("protected");
  expect(left.password).toBe("abcd");
  expect((await rawEvent(id)).closedAt).toBeNull();
});

test("Delete guest data records the totals in the history", async () => {
  const { id } = await createEvent({ date: "2029-01-09", counts: COUNTS });
  await deleteOwnEventData(TEST_HOST, id, NOW);
  expect(await historyOf(id)).toEqual([
    {
      kind: "dataDeleted",
      by: "host",
      at: NOW.toISOString(),
      coming: 3,
      notComing: 2,
    },
  ]);
  expect((await storedEvent(id)).counts).toEqual(EMPTY_COUNTS);
});

test("settings save after Delete guest data is accepted", async () => {
  const { id } = await createEvent({
    date: "2029-01-09",
    frozen: { message: "Sorry", at: FROZEN_AT },
  });
  await deleteOwnEventData(TEST_HOST, id, NOW);
  const stored = await storedEvent(id);
  const input = eventSettingsSchema.parse({
    ...stored,
    title: "Renamed",
  });
  expect(
    await refusedWith(writeEventSettings(TEST_HOST, id, input, NOW, CONFIRMED)),
  ).toBe("ok");
  expect((await storedEvent(id)).title).toBe("Renamed");
});

test("the event's photos stay", async () => {
  const { id } = await createEvent({ date: "2029-01-09" });
  await db.doc(paths.invitation(id)).set({ fields: { names: "A & B" } });
  await upload(`events/${id}/a.webp`);
  await deleteOwnEventData(TEST_HOST, id, NOW);
  expect(await uploaded(`events/${id}/a.webp`)).toBe(true);
});

test("the guest data goes, the invitation stays", async () => {
  const { id, doc } = await createEvent({ date: "2029-01-09" });
  await db.doc(paths.invitation(id)).set({ fields: { names: "A & B" } });
  await db.doc(paths.reply(id, "r1")).set({ status: "going", people: [] });
  await db.doc(paths.guestList(id)).set({ names: [] });
  await db.doc(paths.seating(id)).set({ tables: [] });

  await deleteOwnEventData(TEST_HOST, id, NOW);

  expect(await exists(paths.invitation(id))).toBe(true);
  expect(await exists(paths.reply(id, "r1"))).toBe(false);
  expect(await exists(paths.guestList(id))).toBe(false);
  expect(await exists(paths.seating(id))).toBe(false);
  expect((await storedEvent(id)).invitationVersion).toBe(doc.invitationVersion);
});

test("a reply saved while the data is being deleted goes too", async () => {
  const { id } = await createEvent({ date: "2029-01-09" });
  const late = db.doc(paths.reply(id, "late"));
  /* The reply lands after the parts are gone, just before the card is written. */
  const original = db.runTransaction.bind(db);
  const spy = vi
    .spyOn(db, "runTransaction")
    .mockImplementationOnce(async (update, options) => {
      await late.set({ status: "going", people: [] });
      return original(update, options);
    });
  try {
    await deleteGuestData(id, NOW, "festio");
  } finally {
    spy.mockRestore();
  }
  expect((await late.get()).exists).toBe(false);
  expect((await storedEvent(id)).dataDeleted).toBe(true);
});

test("an invitation saved while the guest data goes stays", async () => {
  const { id } = await createEvent({ date: "2029-01-09" });
  const late = db.doc(paths.invitation(id));
  /* The save lands after the parts are gone, just before the card is written. */
  const original = db.runTransaction.bind(db);
  const spy = vi
    .spyOn(db, "runTransaction")
    .mockImplementationOnce(async (update, options) => {
      await late.set({ fields: { names: "A & B" } });
      return original(update, options);
    });
  try {
    await deleteGuestData(id, NOW, "festio");
  } finally {
    spy.mockRestore();
  }
  expect((await late.get()).exists).toBe(true);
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
    await expect(deleteGuestData(id, NOW, "festio")).rejects.toThrow("stopped");
  } finally {
    spy.mockRestore();
  }
  expect(await storedEvent(id)).toEqual(doc);

  await deleteGuestData(id, NOW, "festio");
  expect((await storedEvent(id)).dataDeleted).toBe(true);
  expect((await db.collection(paths.replies(id)).get()).size).toBe(0);
});

test("guest data already deleted is not deleted again", async () => {
  const { id, doc } = await createEvent({
    date: "2029-01-09",
    dataDeleted: true,
    dataDeletedAt: FROZEN_AT,
    version: 4,
  });
  await db.doc(paths.event(id)).update({
    history: [
      {
        kind: "dataDeleted",
        at: FROZEN_AT,
        by: "host",
        coming: 1,
        notComing: 0,
      },
    ],
  });
  const before = await rawEvent(id);
  await deleteGuestData(id, NOW, "festio");
  expect(await rawEvent(id)).toEqual(before);
  expect((await db.doc(paths.slug(doc.slug)).get()).exists).toBe(false);
});

describe("Delete event", () => {
  /* NOW plus SLUG_BLOCK_DAYS (365): the link stays blocked for the year. */
  const BLOCKED_UNTIL = "2030-01-10T12:00:00.000Z";

  /** Everything of an event: card, invitation, a reply, list, seating, a photo. */
  async function fullEvent(over: Parameters<typeof createEvent>[0]) {
    const created = await createEvent(over);
    const { id } = created;
    await db.doc(paths.invitation(id)).set({ fields: { names: "A & B" } });
    await db.doc(paths.reply(id, "r1")).set({ status: "going", people: [] });
    await db.doc(paths.guestList(id)).set({ names: [] });
    await db.doc(paths.seating(id)).set({ tables: [] });
    await upload(`events/${id}/a.webp`);
    return created;
  }

  async function nothingLeft(id: string) {
    expect(await exists(paths.event(id))).toBe(false);
    expect(await exists(paths.invitation(id))).toBe(false);
    expect(await exists(paths.reply(id, "r1"))).toBe(false);
    expect(await exists(paths.guestList(id))).toBe(false);
    expect(await exists(paths.seating(id))).toBe(false);
    expect(await uploaded(`events/${id}/a.webp`)).toBe(false);
  }

  test("an event yet to come, not frozen, is refused", async () => {
    const { id, doc } = await fullEvent({ date: "2030-06-15" });
    expect(await refusedWith(deleteOwnEvent(TEST_HOST, id, NOW))).toBe(
      "notAllowed",
    );
    expect(await storedEvent(id)).toEqual(doc);
    expect(await exists(paths.invitation(id))).toBe(true);
    expect(await uploaded(`events/${id}/a.webp`)).toBe(true);
  });

  test("another host's event is not found", async () => {
    const { id } = await fullEvent({ date: "2029-01-09" });
    expect(await refusedWith(deleteOwnEvent("someone-else", id, NOW))).toBe(
      "notFound",
    );
    expect(await exists(paths.event(id))).toBe(true);
    expect(await uploaded(`events/${id}/a.webp`)).toBe(true);
  });

  test("a past event goes whole, its link blocked for the year", async () => {
    const { id, doc } = await fullEvent({ date: "2029-01-09" });
    await upload(`events/${id}x/b.webp`);
    await deleteOwnEvent(TEST_HOST, id, NOW);
    await nothingLeft(id);
    expect(await uploaded(`events/${id}x/b.webp`)).toBe(true);
    const slug = (await db.doc(paths.slug(doc.slug)).get()).data();
    expect(slug?.eventId).toBe(id);
    expect((slug?.blockedUntil as Timestamp).toDate().toISOString()).toBe(
      BLOCKED_UNTIL,
    );
  });

  test("a frozen event yet to come goes whole", async () => {
    const { id } = await fullEvent({
      date: "2030-06-15",
      frozen: { message: "Sorry", at: FROZEN_AT },
    });
    await deleteOwnEvent(TEST_HOST, id, NOW);
    await nothingLeft(id);
  });

  test("an event whose guest data is already deleted goes whole, its invitation too", async () => {
    const { id } = await fullEvent({ date: "2029-01-09" });
    await deleteOwnEventData(TEST_HOST, id, NOW);
    expect((await storedEvent(id)).dataDeleted).toBe(true);
    await deleteOwnEvent(TEST_HOST, id, NOW);
    await nothingLeft(id);
  });
});
