import { Timestamp } from "firebase-admin/firestore";
import { describe, expect, it } from "vitest";
import { db } from "@/db/admin";
import { paths } from "@/db/paths";
import type { NewEvent } from "@/db/schemas/new-event";
import { writeNewEvent } from "@/db/writes/new-event";
import { EMPTY_COUNTS, EMPTY_SUMMARY } from "@/lib/guests";
import { newId } from "@/lib/id";
import { newHost } from "../helpers/hosts";
import {
  CONFIRMED,
  NOW,
  refusedWith,
  storedEvent,
  UNCONFIRMED,
} from "../helpers/events";

function input(overrides: Partial<NewEvent> = {}): NewEvent {
  return {
    title: "Maria 30",
    language: "en",
    date: "2029-06-01",
    timeZone: "Europe/Bucharest",
    slug: `test-${newId().replaceAll("-", "").slice(0, 8)}`,
    expectedGuests: 80,
    templateId: "wolf-dance",
    ...overrides,
  };
}

async function slugCard(slug: string) {
  return (await db.doc(paths.slug(slug)).get()).data();
}

async function freeAt(host: string) {
  const data = (await db.doc(paths.user(host)).get()).data();
  return (data?.freeEventAt as Timestamp | undefined)?.toDate();
}

async function usedAt(host: string, at: string) {
  await db
    .doc(paths.user(host))
    .update({ freeEventAt: Timestamp.fromDate(new Date(at)) });
}

describe("writeNewEvent", () => {
  it("refuses an account being deleted, and writes nothing", async () => {
    const host = await newHost();
    await db
      .doc(paths.user(host))
      .update({ deletingAt: Timestamp.fromDate(new Date(NOW)) });
    const data = input();
    const eventId = newId();
    expect(
      await refusedWith(
        writeNewEvent(host, eventId, data, "free", CONFIRMED, NOW),
      ),
    ).toBe("notFound");
    expect((await db.doc(paths.event(eventId)).get()).exists).toBe(false);
    expect(await slugCard(data.slug)).toBeUndefined();
    expect(await freeAt(host)).toBeUndefined();
  });

  it("creates a Hidden free event, its link and the free mark", async () => {
    const host = await newHost();
    const data = input();
    const { eventId } = await writeNewEvent(
      host,
      newId(),
      data,
      "free",
      CONFIRMED,
      NOW,
    );
    const event = await storedEvent(eventId);
    expect(event).toMatchObject({
      ...data,
      hostId: host,
      visibility: "hidden",
      preloaded: false,
      package: "free",
      questions: [],
      counts: EMPTY_COUNTS,
      summary: EMPTY_SUMMARY,
      dataDeleted: false,
      version: 0,
      dataVersion: 0,
      invitationVersion: 0,
    });
    expect(event.createdAt.toDate()).toEqual(NOW);
    expect(await slugCard(data.slug)).toEqual({ eventId });
    expect(await freeAt(host)).toEqual(NOW);
  });

  it("refuses an unconfirmed email and writes nothing", async () => {
    const host = await newHost();
    const data = input();
    expect(
      await refusedWith(
        writeNewEvent(host, newId(), data, "free", UNCONFIRMED, NOW),
      ),
    ).toBe("unverified");
    expect(await slugCard(data.slug)).toBeUndefined();
    expect(await freeAt(host)).toBeUndefined();
  });

  it("refuses a second free event the same year", async () => {
    const host = await newHost();
    await usedAt(host, "2029-01-01T00:30:00+02:00");
    const data = input();
    expect(
      await refusedWith(
        writeNewEvent(host, newId(), data, "free", CONFIRMED, NOW),
      ),
    ).toBe("freeUsed");
    expect(await slugCard(data.slug)).toBeUndefined();
  });

  it("counts the year on Festio's one clock, whatever the event's zone", async () => {
    const host = await newHost();
    /* Bucharest's 2029; in Pago Pago (UTC−11) that moment is still 31 Dec 2028. */
    await usedAt(host, "2029-01-01T00:30:00+02:00");
    expect(
      await refusedWith(
        writeNewEvent(
          host,
          newId(),
          input({ timeZone: "Pacific/Pago_Pago" }),
          "free",
          CONFIRMED,
          new Date("2029-01-02T12:00:00Z"),
        ),
      ),
    ).toBe("freeUsed");
  });

  it("allows one after the reset", async () => {
    const host = await newHost();
    await usedAt(host, "2028-12-31T12:00:00+02:00");
    expect(
      await refusedWith(
        writeNewEvent(host, newId(), input(), "free", CONFIRMED, NOW),
      ),
    ).toBe("ok");
    expect(await freeAt(host)).toEqual(NOW);
  });

  it("refuses a paid template", async () => {
    const host = await newHost();
    expect(
      await refusedWith(
        writeNewEvent(
          host,
          newId(),
          input({ templateId: "olive-garden" }),
          "signature",
          CONFIRMED,
          NOW,
        ),
      ),
    ).toBe("paymentsSoon");
  });

  it("refuses a taken link without spending the free event", async () => {
    const host = await newHost();
    const data = input();
    await db.doc(paths.slug(data.slug)).set({ eventId: newId() });
    expect(
      await refusedWith(
        writeNewEvent(host, newId(), data, "free", CONFIRMED, NOW),
      ),
    ).toBe("slugTaken");
    expect(await freeAt(host)).toBeUndefined();
  });

  it("refuses a reserved link", async () => {
    const host = await newHost();
    expect(
      await refusedWith(
        writeNewEvent(
          host,
          newId(),
          input({ slug: "status" }),
          "free",
          CONFIRMED,
          NOW,
        ),
      ),
    ).toBe("invalid");
  });

  it("refuses today and the past, allows tomorrow", async () => {
    const today = await newHost();
    expect(
      await refusedWith(
        writeNewEvent(
          today,
          newId(),
          input({ date: "2029-01-10" }),
          "free",
          CONFIRMED,
          NOW,
        ),
      ),
    ).toBe("datePast");
    const tomorrow = await newHost();
    expect(
      await refusedWith(
        writeNewEvent(
          tomorrow,
          newId(),
          input({ date: "2029-01-11" }),
          "free",
          CONFIRMED,
          NOW,
        ),
      ),
    ).toBe("ok");
  });

  it("refuses an unknown template", async () => {
    const host = await newHost();
    expect(
      await refusedWith(
        writeNewEvent(
          host,
          newId(),
          input({ templateId: "nope" }),
          null,
          CONFIRMED,
          NOW,
        ),
      ),
    ).toBe("invalid");
  });

  it("only one of two at once", async () => {
    const host = await newHost();
    const results = await Promise.allSettled([
      writeNewEvent(host, newId(), input(), "free", CONFIRMED, NOW),
      writeNewEvent(host, newId(), input(), "free", CONFIRMED, NOW),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const failed = results.find((r) => r.status === "rejected");
    expect(await refusedWith(Promise.reject(failed?.reason))).toBe("freeUsed");
    const events = await db
      .collection("events")
      .where("hostId", "==", host)
      .get();
    expect(events.size).toBe(1);
  });

  it("a second call with the same id returns it and writes nothing", async () => {
    const host = await newHost();
    const id = newId();
    const data = input();
    expect(await writeNewEvent(host, id, data, "free", CONFIRMED, NOW)).toEqual(
      { eventId: id },
    );
    const later = new Date("2029-01-10T15:00:00Z");
    const again = input();
    expect(
      await writeNewEvent(host, id, again, "free", CONFIRMED, later),
    ).toEqual({ eventId: id });
    expect(await slugCard(again.slug)).toBeUndefined();
    expect(await freeAt(host)).toEqual(NOW);
    expect(await slugCard(data.slug)).toEqual({ eventId: id });
    const events = await db
      .collection("events")
      .where("hostId", "==", host)
      .get();
    expect(events.size).toBe(1);
    expect((await storedEvent(id)).createdAt.toDate()).toEqual(NOW);
  });

  it("another host's id is refused", async () => {
    const owner = await newHost();
    const id = newId();
    await writeNewEvent(owner, id, input(), "free", CONFIRMED, NOW);
    const other = await newHost();
    const data = input();
    expect(
      await refusedWith(writeNewEvent(other, id, data, "free", CONFIRMED, NOW)),
    ).toBe("notFound");
    expect(await slugCard(data.slug)).toBeUndefined();
    expect(await freeAt(other)).toBeUndefined();
    expect((await storedEvent(id)).hostId).toBe(owner);
  });

  it("an id that isn't a UUID is refused", async () => {
    const host = await newHost();
    const data = input();
    expect(
      await refusedWith(
        writeNewEvent(host, "events-x", data, "free", CONFIRMED, NOW),
      ),
    ).toBe("invalid");
    expect(await slugCard(data.slug)).toBeUndefined();
    expect(await freeAt(host)).toBeUndefined();
  });
});
