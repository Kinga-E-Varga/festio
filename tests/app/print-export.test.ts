import { once } from "node:events";
import { createServer, type Server } from "node:http";
import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import { countHostSave } from "@/db/writes/rate-limit";
import { EXPORT_LIMIT_PER_HOUR } from "@/lib/config";
import { SEED_HOST } from "../../seed/build";
import { createEvent, TEST_HOST } from "../helpers/events";
import { APP_URL, PRINTER_PORT } from "./global";
import { hostCookie } from "./session";

/*
 * Export: the card's PDF for its host alone, from the PDF service. A stand-in
 * takes the service's place here and keeps what it was asked for.
 */

let printer: Server;
let asked: string[] = [];
let answer = 200;

beforeAll(async () => {
  printer = createServer(async (request, response) => {
    let body = "";
    for await (const chunk of request) body += chunk;
    asked.push((JSON.parse(body) as { path: string }).path);
    response.writeHead(answer).end("%PDF-stand-in");
  });
  printer.listen(PRINTER_PORT);
  await once(printer, "listening");
});

afterAll(() => {
  printer.close();
});

beforeEach(() => {
  asked = [];
  answer = 200;
});

const exportCard = (id: string, cookie = "") =>
  fetch(`${APP_URL}/api/prints/${id}`, {
    method: "POST",
    headers: { Cookie: cookie },
  });

const mine = { hostId: SEED_HOST.uid };

/** A host of this test's own: its hour of exports is used up here. */
const BUSY_HOST = {
  uid: "host-exports",
  email: "exports@festio.test",
  password: "festio-exports",
  name: "Exports",
};

test("the host gets the PDF of their saved card, named after its link", async () => {
  const { id, doc } = await createEvent(mine);
  const file = await exportCard(id, await hostCookie(SEED_HOST));
  expect(file.status).toBe(200);
  expect(await file.text()).toBe("%PDF-stand-in");
  expect(file.headers.get("content-type")).toBe("application/pdf");
  expect(file.headers.get("content-disposition")).toBe(
    `attachment; filename="${doc.slug}.pdf"`,
  );
  expect(file.headers.get("cache-control")).toBe("private, no-store");
  expect(asked).toHaveLength(1);
  expect(asked[0].startsWith(`/paper/${id}?pass=`)).toBe(true);
});

test("a past event's card still exports", async () => {
  const { id } = await createEvent({ ...mine, date: "2020-03-01" });
  expect((await exportCard(id, await hostCookie(SEED_HOST))).status).toBe(200);
});

test("nobody else gets it, and the PDF service is never asked", async () => {
  const cookie = await hostCookie(SEED_HOST);
  const { id } = await createEvent(mine);
  const theirs = await createEvent({ hostId: TEST_HOST });
  const undesigned = await createEvent({ ...mine, templateId: undefined });

  const signedOut = await exportCard(id);
  expect(signedOut.status).toBe(401);
  expect(await signedOut.json()).toEqual({ error: "notFound" });
  for (const other of [theirs.id, undesigned.id, "no-such-event"]) {
    const refused = await exportCard(other, cookie);
    expect(refused.status, other).toBe(404);
    expect(await refused.json()).toEqual({ error: "notFound" });
  }
  expect(asked).toEqual([]);
});

test("a PDF that can't be made is said to have failed", async () => {
  answer = 502;
  const { id } = await createEvent(mine);
  const failed = await exportCard(id, await hostCookie(SEED_HOST));
  expect(failed.status).toBe(502);
  expect(await failed.json()).toEqual({ error: "failed" });
});

test("over the hour's limit, no more", async () => {
  const { id } = await createEvent({ hostId: BUSY_HOST.uid });
  const cookie = await hostCookie(BUSY_HOST);
  const now = new Date();
  for (let at = 0; at < EXPORT_LIMIT_PER_HOUR; at++) {
    await countHostSave(BUSY_HOST.uid, now, "export");
  }
  const refused = await exportCard(id, cookie);
  expect(refused.status).toBe(429);
  expect(await refused.json()).toEqual({ error: "tooMany" });
  expect(asked).toEqual([]);
});
