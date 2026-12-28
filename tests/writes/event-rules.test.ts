import { Timestamp } from "firebase-admin/firestore";
import { describe, expect, test } from "vitest";
import { db } from "@/db/admin";
import { paths } from "@/db/paths";
import { eventSettingsSchema, type EventDoc } from "@/db/schemas/event";
import {
  writeEventSettings,
  writeFreeze,
  writeFreezeMessage,
  writeConcertina,
  writePrintSettings,
  writeReopen,
} from "@/db/writes/event";
import { deleteOwnEventData } from "@/db/writes/delete-event";
import { writeInvitation } from "@/db/writes/invitation";
import { writeGuestReply } from "@/db/writes/guest-reply";
import { HOUR_MS } from "@/lib/event";
import { EMPTY_COUNTS, EMPTY_SUMMARY } from "@/lib/guests";
import {
  CONFIRMED,
  createEvent,
  guestInput,
  listNames,
  newVisitor,
  NOW,
  refusedWith,
  saveList,
  storedEvent,
  TEST_HOST,
} from "../helpers/events";
import type { ConcertinaSettings } from "@/types/print";

/*
 * Past and frozen are the saves' own rules, on the event's clock. NOW is
 * 2029-01-10T12:00Z, the 10th in Bucharest (the tests' events' zone).
 */

/** Diet, answered by a reply: locked until a fresh start. */
const DIET_ANSWERED = {
  id: "diet",
  suggested: true,
  required: false,
  archived: false,
  answered: true,
} as const;

const PRINT = {
  shape: "flat",
  tinted: true,
  headline: "Hi",
  note: "Reply",
} as const;

const CONCERTINA: ConcertinaSettings = {
  tinted: true,
  second: "text",
  third: "location",
  last: "reply",
  text: "Join us",
  times: [{ place: "Party\nHall", time: "18:00", date: "2027-06-04" }],
  noteTexts: [{ title: "Books", body: "" }],
  noteColors: true,
  hiddenEvents: ["2027-06-05\n15:00\nCake"],
  scheduleTitle: "The day",
  locationTitle: "Where",
  contactTitle: "Call us",
  replyTitle: "Coming?",
};

const FROZEN = {
  frozen: {
    message: "Sorry",
    at: Timestamp.fromDate(new Date("2029-01-05T10:00:00Z")),
  },
};

test("a past event can't be frozen", async () => {
  const { id } = await createEvent({ date: "2029-01-09" });
  expect(await refusedWith(writeFreeze(TEST_HOST, id, "Sorry", NOW))).toBe(
    "notAllowed",
  );
  expect((await storedEvent(id)).frozen).toBeNull();
});

test("an event can't be frozen on its own day", async () => {
  const { id } = await createEvent({ date: "2029-01-10" });
  expect(await refusedWith(writeFreeze(TEST_HOST, id, "Sorry", NOW))).toBe(
    "notAllowed",
  );
  expect((await storedEvent(id)).frozen).toBeNull();
});

test("an event can be frozen the day before", async () => {
  const { id } = await createEvent({ date: "2029-01-11" });
  await writeFreeze(TEST_HOST, id, "Sorry", NOW);
  const { frozen } = await storedEvent(id);
  expect(frozen?.message).toBe("Sorry");
  expect(frozen?.at.toDate().toISOString()).toBe(NOW.toISOString());
});

test("a frozen event can't be frozen again", async () => {
  const { id } = await createEvent({ date: "2030-06-15", ...FROZEN });
  expect(await refusedWith(writeFreeze(TEST_HOST, id, "Again", NOW))).toBe(
    "notAllowed",
  );
  expect((await storedEvent(id)).frozen?.message).toBe("Sorry");
});

test("a frozen event yet to come reopens on its own date", async () => {
  const { id } = await createEvent({ date: "2030-06-15", ...FROZEN });
  await writeReopen(TEST_HOST, id, NOW, { date: "2030-06-15" });
  const stored = await storedEvent(id);
  expect(stored.frozen).toBeNull();
  expect(stored.date).toBe("2030-06-15");
});

test("a frozen event whose day has passed reopens only with a date ahead", async () => {
  const { id } = await createEvent({ date: "2029-01-09", ...FROZEN });
  const reopen = (date: string) =>
    refusedWith(writeReopen(TEST_HOST, id, NOW, { date }));
  expect(await reopen("2029-01-09")).toBe("datePast");
  /* Today is the 10th: a new date must be a day still to come. */
  expect(await reopen("2029-01-10")).toBe("datePast");
  expect((await storedEvent(id)).frozen).toBeDefined();
  expect(await reopen("2029-03-01")).toBe("ok");
  const stored = await storedEvent(id);
  expect(stored.frozen).toBeNull();
  expect(stored.date).toBe("2029-03-01");
});

test("a frozen event reopens years later", async () => {
  const { id } = await createEvent({ date: "2029-01-09", ...FROZEN });
  const years = new Date("2033-05-01T12:00:00Z");
  await writeReopen(TEST_HOST, id, years, { date: "2033-06-01" });
  expect((await storedEvent(id)).date).toBe("2033-06-01");
});

test("a new date sends a custom reply close back to the default", async () => {
  const { id } = await createEvent({
    date: "2030-06-15",
    repliesCloseAt: "2030-06-10T18:00:00",
    ...FROZEN,
  });
  await writeReopen(TEST_HOST, id, NOW, { date: "2030-07-01" });
  const stored = await storedEvent(id);
  expect(stored.date).toBe("2030-07-01");
  expect(stored.repliesCloseAt).toBeUndefined();
});

test("the same date keeps a custom reply close", async () => {
  const { id } = await createEvent({
    date: "2030-06-15",
    repliesCloseAt: "2030-06-10T18:00:00",
    ...FROZEN,
  });
  await writeReopen(TEST_HOST, id, NOW, { date: "2030-06-15" });
  expect((await storedEvent(id)).repliesCloseAt).toBe("2030-06-10T18:00:00");
});

test("a settings form opened before a reopen can't put the old date back", async () => {
  const { id } = await createEvent({ date: "2029-01-09", ...FROZEN });
  const before = await storedEvent(id);
  await writeReopen(TEST_HOST, id, NOW, { date: "2029-03-01" });
  const stale = settingsOf(before, { title: "New title" });
  expect(
    await refusedWith(writeEventSettings(TEST_HOST, id, stale, NOW, CONFIRMED)),
  ).toBe("stale");
  expect((await storedEvent(id)).date).toBe("2029-03-01");
});

test("an event that isn't frozen can't be reopened", async () => {
  const { id } = await createEvent();
  expect(
    await refusedWith(writeReopen(TEST_HOST, id, NOW, { date: "2030-06-15" })),
  ).toBe("notAllowed");
});

test("a frozen event's note can be changed, nothing else", async () => {
  const { id } = await createEvent({ date: "2030-06-15", ...FROZEN });
  await writeFreezeMessage(TEST_HOST, id, "Postponed to autumn");
  const stored = await storedEvent(id);
  expect(stored.frozen?.message).toBe("Postponed to autumn");
  expect(stored.frozen?.at.toDate()).toEqual(FROZEN.frozen.at.toDate());
  expect(stored.history).toEqual([]);
});

test("an event that isn't frozen has no note to change", async () => {
  const { id } = await createEvent();
  expect(
    await refusedWith(writeFreezeMessage(TEST_HOST, id, "Postponed")),
  ).toBe("notAllowed");
  expect((await storedEvent(id)).frozen).toBeNull();
});

/** What Event settings sends for this card, with these changes. */
function settingsOf(doc: EventDoc, changes: Partial<EventDoc> = {}) {
  return eventSettingsSchema.parse({ ...doc, ...changes });
}

/** The card's history, each moment as an ISO string. */
async function historyOf(id: string) {
  const data = (await db.doc(paths.event(id)).get()).data() ?? {};
  const history = (data.history ?? []) as { at: Timestamp }[];
  return history.map(({ at, ...entry }) => ({
    ...entry,
    at: at.toDate().toISOString(),
  }));
}

test("freeze and reopen are recorded in the history, in order", async () => {
  const { id } = await createEvent({ date: "2030-06-15" });
  const second = new Date(NOW.getTime() + HOUR_MS);
  const third = new Date(NOW.getTime() + 2 * HOUR_MS);
  await writeFreeze(TEST_HOST, id, "Sorry", NOW);
  await writeReopen(TEST_HOST, id, second, { date: "2030-06-15" });
  await writeFreeze(TEST_HOST, id, "Sorry again", third);
  expect(await historyOf(id)).toEqual([
    { kind: "frozen", by: "host", at: NOW.toISOString() },
    { kind: "reopened", by: "host", at: second.toISOString() },
    { kind: "frozen", by: "host", at: third.toISOString() },
  ]);
});

test("while frozen, the date can't change", async () => {
  const { id, doc } = await createEvent({ date: "2030-06-15", ...FROZEN });
  const input = settingsOf(doc, { date: "2030-07-01" });
  expect(
    await refusedWith(writeEventSettings(TEST_HOST, id, input, NOW, CONFIRMED)),
  ).toBe("dateLocked");
  expect((await storedEvent(id)).date).toBe("2030-06-15");
});

test("settings save while frozen is accepted", async () => {
  const { id, doc } = await createEvent({ date: "2030-06-15", ...FROZEN });
  const input = settingsOf(doc, { title: "Postponed", visibility: "hidden" });
  expect(
    await refusedWith(writeEventSettings(TEST_HOST, id, input, NOW, CONFIRMED)),
  ).toBe("ok");
  const stored = await storedEvent(id);
  expect(stored.title).toBe("Postponed");
  expect(stored.visibility).toBe("hidden");
  expect(stored.frozen?.message).toBe("Sorry");
});

test("a closed event refuses settings saves", async () => {
  const { id, doc } = await createEvent({
    date: "2028-11-01",
    dataDeleted: true,
    visibility: "hidden",
  });
  await db
    .doc(paths.event(id))
    .update({ closedAt: Timestamp.fromDate(new Date("2029-01-01T01:00:00Z")) });
  const input = settingsOf(doc, { title: "Renamed" });
  expect(
    await refusedWith(writeEventSettings(TEST_HOST, id, input, NOW, CONFIRMED)),
  ).toBe("notAllowed");
  expect((await storedEvent(id)).title).toBe(doc.title);
});

/*
 * Reopen with replies on record asks the host: keep them, or delete them and
 * start fresh. A fresh start deletes the replies only: the pre-loaded list and
 * the seating chart are the host's own planning and stay. It is not a guest
 * data deletion: no `dataDeleted`, nothing in the history but the reopen.
 */
describe("Reopen and the replies before the freeze", () => {
  /** An event ahead with two list names, a reply from one of them and one from a stranger, then frozen. */
  async function frozenWithReplies() {
    const { id, doc } = await createEvent({
      date: "2030-06-15",
      questions: [DIET_ANSWERED],
    });
    await saveList(id, listNames(["Ana Pop", "Dan Ion"]));
    await db.doc(paths.seating(id)).set({ tables: [], seats: {}, version: 0 });
    for (const names of [["Ana Pop"], ["Zed Stranger"]]) {
      await writeGuestReply(id, doc.slug, guestInput(names), newVisitor(), NOW);
    }
    await writeFreeze(TEST_HOST, id, "Sorry", NOW);
    return { id, before: await storedEvent(id) };
  }
  const later = new Date(NOW.getTime() + HOUR_MS);

  test("kept, the replies and their counts stay as they were", async () => {
    const { id, before } = await frozenWithReplies();
    await writeReopen(TEST_HOST, id, later, { date: "2030-06-15" });
    expect((await db.collection(paths.replies(id)).get()).size).toBe(2);
    const after = await storedEvent(id);
    expect(after.questions).toEqual([DIET_ANSWERED]);
    expect(after.frozen).toBeNull();
    expect(after.counts).toEqual(before.counts);
    expect(after.counts.coming).toBe(2);
  });

  test("a fresh start deletes the replies only, the list and seating stay", async () => {
    const { id, before } = await frozenWithReplies();
    await writeReopen(TEST_HOST, id, later, {
      date: "2030-06-15",
      freshStart: true,
    });

    expect((await db.collection(paths.replies(id)).get()).size).toBe(0);
    expect((await db.doc(paths.seating(id)).get()).exists).toBe(true);
    const list = await db.doc(paths.guestList(id)).get();
    expect(list.data()?.names).toHaveLength(2);

    const after = await storedEvent(id);
    expect(after.frozen).toBeNull();
    expect(after.dataDeleted).toBe(false);
    /* No replies, two list names still waiting for theirs. */
    expect(after.counts).toEqual({ ...EMPTY_COUNTS, waiting: 2 });
    expect(after.summary).toEqual(EMPTY_SUMMARY);
    expect(after.dataVersion).toBeGreaterThan(before.dataVersion);
    /* No answers left: the questions can change again. */
    expect(after.questions).toEqual([{ ...DIET_ANSWERED, answered: false }]);
    expect(await historyOf(id)).toEqual([
      { kind: "frozen", by: "host", at: NOW.toISOString() },
      { kind: "reopened", by: "host", at: later.toISOString() },
    ]);
  });

  test("a fresh start refused leaves the replies", async () => {
    const { id } = await frozenWithReplies();
    const dayAfter = new Date("2030-06-16T12:00:00Z");
    expect(
      await refusedWith(
        writeReopen(TEST_HOST, id, dayAfter, {
          date: "2030-06-15",
          freshStart: true,
        }),
      ),
    ).toBe("datePast");
    expect((await db.collection(paths.replies(id)).get()).size).toBe(2);
  });
});

test("after Delete guest data while frozen, Reopen starts empty", async () => {
  const { id, doc } = await createEvent({ date: "2030-06-15" });
  await saveList(id, listNames(["Ana Pop"]));
  await writeGuestReply(
    id,
    doc.slug,
    guestInput(["Ana Pop"]),
    newVisitor(),
    NOW,
  );
  await writeFreeze(TEST_HOST, id, "Sorry", NOW);
  const deleted = new Date(NOW.getTime() + HOUR_MS);
  const reopened = new Date(NOW.getTime() + 2 * HOUR_MS);
  await deleteOwnEventData(TEST_HOST, id, deleted);
  await writeReopen(TEST_HOST, id, reopened, { date: "2030-06-15" });

  const after = await storedEvent(id);
  expect(after.frozen).toBeNull();
  expect(after.dataDeleted).toBe(false);
  expect(after.dataDeletedAt).toBeUndefined();
  expect(after.counts).toEqual(EMPTY_COUNTS);
  expect(await historyOf(id)).toEqual([
    { kind: "frozen", by: "host", at: NOW.toISOString() },
    {
      kind: "dataDeleted",
      by: "host",
      at: deleted.toISOString(),
      coming: 1,
      notComing: 0,
    },
    { kind: "reopened", by: "host", at: reopened.toISOString() },
  ]);
});

/*
 * From the day after the event (`pastOn`), unless frozen, the invitation,
 * its print settings and Event settings are read only. The guest list stays
 * open until its data is deleted.
 */
describe("a past event is read only", () => {
  const PAST = { date: "2029-01-09" };
  const simpleCard = {
    kind: "simple",
    values: { title: "Changed" },
    envelope: true,
    opening: "slide",
    version: 0,
  } as const;

  test("Event settings are refused", async () => {
    const { id, doc } = await createEvent(PAST);
    const input = settingsOf(doc, { title: "Renamed" });
    expect(
      await refusedWith(
        writeEventSettings(TEST_HOST, id, input, NOW, CONFIRMED),
      ),
    ).toBe("notAllowed");
    expect((await storedEvent(id)).title).toBe(doc.title);
  });

  test("on the event's own day, settings still save", async () => {
    const { id, doc } = await createEvent({ date: "2029-01-10" });
    const input = settingsOf(doc, { title: "Renamed" });
    expect(
      await refusedWith(
        writeEventSettings(TEST_HOST, id, input, NOW, CONFIRMED),
      ),
    ).toBe("ok");
  });

  test("the invitation is refused", async () => {
    const { id } = await createEvent(PAST);
    expect(
      await refusedWith(
        writeInvitation(TEST_HOST, id, async () => simpleCard, undefined, NOW),
      ),
    ).toBe("notAllowed");
    expect((await db.doc(paths.invitation(id)).get()).exists).toBe(false);
  });

  test("print settings are refused", async () => {
    const { id } = await createEvent(PAST);
    expect(
      await refusedWith(writePrintSettings(TEST_HOST, id, PRINT, NOW)),
    ).toBe("notAllowed");
    expect((await storedEvent(id)).print).toBeUndefined();
    expect(
      await refusedWith(writeConcertina(TEST_HOST, id, CONCERTINA, NOW)),
    ).toBe("notAllowed");
    expect((await storedEvent(id)).concertina).toBeUndefined();
  });

  test("frozen, its settings, invitation and print still save", async () => {
    const { id, doc } = await createEvent({ ...PAST, ...FROZEN });
    const input = settingsOf(doc, { title: "Renamed" });
    expect(
      await refusedWith(
        writeEventSettings(TEST_HOST, id, input, NOW, CONFIRMED),
      ),
    ).toBe("ok");
    expect(
      await refusedWith(
        writeInvitation(TEST_HOST, id, async () => simpleCard, undefined, NOW),
      ),
    ).toBe("ok");
    expect(
      await refusedWith(writePrintSettings(TEST_HOST, id, PRINT, NOW)),
    ).toBe("ok");
    expect(
      await refusedWith(writeConcertina(TEST_HOST, id, CONCERTINA, NOW)),
    ).toBe("ok");
    /* Each printable keeps its own settings. */
    const saved = await storedEvent(id);
    expect(saved.concertina).toEqual(CONCERTINA);
    expect(saved.print).toEqual(PRINT);
  });
});
