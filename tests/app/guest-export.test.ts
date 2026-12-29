import { strFromU8, unzipSync } from "fflate";
import { Timestamp } from "firebase-admin/firestore";
import { expect, test } from "vitest";
import { writeGuestReply } from "@/db/writes/guest-reply";
import { writeGuestChanges } from "@/db/writes/guests";
import { countHostSave } from "@/db/writes/rate-limit";
import { db } from "@/db/admin";
import { EXPORT_LIMIT_PER_HOUR } from "@/lib/config";
import { SEED_HOST } from "../../seed/build";
import {
  createEvent,
  guestInput,
  listNames,
  newVisitor,
  NOW,
  TEST_HOST,
} from "../helpers/events";
import { APP_URL } from "./global";
import { hostCookie } from "./session";

/* Export guest data: the event's Excel file, for its host alone. */

const mine = { hostId: SEED_HOST.uid };
const READER = { locale: "en", zone: "Europe/Bucharest" };

const exportGuests = (id: string, cookie = "", body: unknown = READER) =>
  fetch(`${APP_URL}/api/guest-export/${id}`, {
    method: "POST",
    headers: { Cookie: cookie, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

/** The seed host's event with Zoltán's reply in it, then changed as given. */
async function repliedEvent(change: Record<string, unknown> = {}) {
  const event = await createEvent(mine);
  await writeGuestReply(
    event.id,
    event.doc.slug,
    guestInput(["Zoltán"]),
    newVisitor(),
    NOW,
  );
  if (Object.keys(change).length > 0)
    await db.doc(`events/${event.id}`).update(change);
  return event;
}

/** A part of the answered Excel file, as text. */
async function part(file: Response, path: string): Promise<string> {
  return strFromU8(unzipSync(new Uint8Array(await file.arrayBuffer()))[path]);
}

/** Hosts of these tests' own, whose hour of exports they count or use up. */
const host = (uid: string) => ({
  uid,
  email: `${uid}@festio.test`,
  password: `festio-${uid}`,
  name: uid,
});

test("the host gets an Excel file named after the link, with the guest in it", async () => {
  const { id, doc } = await repliedEvent();
  const file = await exportGuests(id, await hostCookie(SEED_HOST));
  expect(file.status).toBe(200);
  expect(file.headers.get("content-type")).toBe(
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  );
  expect(file.headers.get("content-disposition")).toBe(
    `attachment; filename="${doc.slug}-guests.xlsx"`,
  );
  expect(file.headers.get("cache-control")).toBe("private, no-store");
  expect(await part(file, "xl/sharedStrings.xml")).toContain("Zoltán");
});

test("it is in the language the host reads Festio in", async () => {
  const { id } = await repliedEvent();
  const file = await exportGuests(id, await hostCookie(SEED_HOST), {
    ...READER,
    locale: "hu",
  });
  const book = await part(file, "xl/workbook.xml");
  expect(book).toContain('name="Összegzés"');
  expect(book).toContain('name="Válaszok"');
});

test("a past event and a frozen one still export", async () => {
  const cookie = await hostCookie(SEED_HOST);
  const past = await repliedEvent({ date: "2020-03-01" });
  const frozen = await repliedEvent({
    frozen: { at: Timestamp.fromDate(NOW), message: "Called off" },
  });
  expect((await exportGuests(past.id, cookie)).status).toBe(200);
  expect((await exportGuests(frozen.id, cookie)).status).toBe(200);
});

test("nobody else gets it, nor anyone once the guest data is deleted", async () => {
  const cookie = await hostCookie(SEED_HOST);
  const { id } = await repliedEvent();
  const theirs = await repliedEvent({ hostId: TEST_HOST });
  const deleted = await repliedEvent({
    dataDeleted: true,
    dataDeletedAt: Timestamp.fromDate(NOW),
  });

  expect((await exportGuests(id)).status).toBe(401);
  for (const other of [theirs.id, deleted.id, "no-such-event"]) {
    const refused = await exportGuests(other, cookie);
    expect(refused.status, other).toBe(404);
    expect(await refused.json()).toEqual({ error: "notFound" });
  }
});

test("a browser that can't tell its time zone still gets the file, in UTC", async () => {
  const { id } = await repliedEvent();
  const file = await exportGuests(id, await hostCookie(SEED_HOST), {
    ...READER,
    zone: "Etc/Unknown",
  });
  expect(file.status).toBe(200);
  /* The reply came at noon UTC on 10 January 2029: half a day into Excel's day 47128. */
  expect(await part(file, "xl/worksheets/sheet2.xml")).toContain(
    "<v>47128.5</v>",
  );
});

test("an unknown language, or no body, is turned away", async () => {
  const cookie = await hostCookie(SEED_HOST);
  const { id } = await repliedEvent();
  for (const body of [{ ...READER, locale: "de" }, null]) {
    expect((await exportGuests(id, cookie, body)).status).toBe(400);
  }
});

test("nothing to export says so and costs none of the hour; one name added, it exports", async () => {
  const QUIET = host("host-quiet");
  const cookie = await hostCookie(QUIET);
  const { id } = await createEvent({ hostId: QUIET.uid, preloaded: true });
  const empty = await exportGuests(id, cookie);
  expect(empty.status).toBe(409);
  expect(await empty.json()).toEqual({ error: "empty" });

  await writeGuestChanges(
    QUIET.uid,
    id,
    {
      replies: { put: [], remove: [] },
      list: { names: listNames(["Eva"]), version: 0 },
    },
    NOW,
  );
  /* All but one of the hour: the last goes to the export, as the empty try took none. */
  for (let at = 1; at < EXPORT_LIMIT_PER_HOUR; at++)
    await countHostSave(QUIET.uid, new Date(), "export");
  const file = await exportGuests(id, cookie);
  expect(file.status).toBe(200);
  expect(await part(file, "xl/sharedStrings.xml")).toContain("Eva");
});

test("over the hour's limit, no more", async () => {
  const BUSY = host("host-busy-export");
  const cookie = await hostCookie(BUSY);
  const { id } = await repliedEvent({ hostId: BUSY.uid });
  for (let at = 0; at < EXPORT_LIMIT_PER_HOUR; at++)
    await countHostSave(BUSY.uid, new Date(), "export");
  const refused = await exportGuests(id, cookie);
  expect(refused.status).toBe(429);
  expect(await refused.json()).toEqual({ error: "tooMany" });
});
