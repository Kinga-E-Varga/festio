import { randomUUID } from "node:crypto";
import { Timestamp } from "firebase-admin/firestore";
import { expect, test } from "vitest";
import { db, storage } from "@/db/admin";
import { paths } from "@/db/paths";
import { paperPass } from "@/db/secret";
import { PAPER_PASS_SECONDS } from "@/lib/config";
import { SEED_HOST } from "../../seed/build";
import { createEvent } from "../helpers/events";
import { photoBytes } from "../helpers/uploads";
import { inviteHost, page } from "./fetch";
import { hostCookie } from "./session";

/*
 * The paper page: a printable as it is printed, for the PDF service alone. It
 * has no host's session, so a signed pass for that one event opens it.
 */

const paper = (id: string, pass?: string) =>
  `/paper/${id}${pass === undefined ? "" : `?pass=${pass}`}`;

test("without its own fresh pass the paper page is not found, to its host too", async () => {
  const { id } = await createEvent({ hostId: SEED_HOST.uid });
  const other = await createEvent({ hostId: SEED_HOST.uid });
  const cookie = await hostCookie(SEED_HOST);
  const old = new Date(Date.now() - (PAPER_PASS_SECONDS + 5) * 1000);
  const passes = [
    undefined,
    "",
    paperPass(id, old),
    paperPass(other.id, new Date()),
  ];
  for (const pass of passes) {
    expect((await page(paper(id, pass))).status).toBe(404);
    expect((await page(paper(id, pass), cookie)).status).toBe(404);
  }
});

test("its pass opens it signed out, never indexed and never cached", async () => {
  const { id } = await createEvent();
  const answer = await page(paper(id, paperPass(id, new Date())));
  expect(answer.status).toBe(200);
  expect(answer.headers["x-robots-tag"]).toContain("noindex");
  expect(answer.headers["cache-control"]).toContain("no-store");
});

test("it is on the host app only, never on an invitation's address", async () => {
  const { id, doc } = await createEvent();
  const path = paper(id, paperPass(id, new Date()));
  expect((await page(path, undefined, inviteHost(doc.slug))).status).toBe(404);
});

test("a deleted event without its invitation has no paper page", async () => {
  const status = async (invitationKept: boolean) => {
    const { id } = await createEvent({
      dataDeleted: true,
      closedAt: Timestamp.now(),
      invitationKept,
    });
    return (await page(paper(id, paperPass(id, new Date())))).status;
  };
  expect(await status(false)).toBe(404);
  expect(await status(true)).toBe(200);
});

test("a closed event's photo opens with its event's pass alone", async () => {
  const { id } = await createEvent({
    dataDeleted: true,
    closedAt: Timestamp.now(),
    invitationKept: true,
  });
  const other = await createEvent();
  const uuid = randomUUID();
  await storage
    .bucket()
    .file(`events/${id}/${uuid}`)
    .save(photoBytes("webp", 100), { contentType: "image/webp" });
  const photo = `/api/photos/${id}/${uuid}`;

  expect((await page(photo)).status).toBe(404);
  const wrong = paperPass(other.id, new Date());
  expect((await page(`${photo}?pass=${wrong}`)).status).toBe(404);
  const right = await page(`${photo}?pass=${paperPass(id, new Date())}`);
  expect(right.status).toBe(200);
  expect(right.headers["cache-control"]).toBe("private, no-store");
});

/* Each page's size in mm with its bleed, and how many: what the PDF service saves and checks. */
test("a Signature card's paper is one strip", async () => {
  const { id } = await createEvent({
    package: "signature",
    templateId: "olive-garden",
  });
  const { body } = await page(paper(id, paperPass(id, new Date())));
  expect(body).toContain('data-paper="154x426x1x3"');
});

test("a simple card's paper is its own front and the way to the invitation", async () => {
  const { id, doc } = await createEvent({ invitationVersion: 1 });
  await db.doc(paths.invitation(id)).set({
    kind: "simple",
    values: { title1: "Paper check line" },
    envelope: true,
    version: 1,
  });
  const { body } = await page(paper(id, paperPass(id, new Date())));
  expect(body).toContain('data-paper="111x154x2x3"');
  expect(body).toContain(">Paper check line</p>");
  expect(body).toContain(`>${inviteHost(doc.slug)}</span>`);
});

test("a folded card's paper is a sheet twice as wide", async () => {
  const { id } = await createEvent({
    print: { shape: "folded", tinted: false, headline: "Hi", note: "Reply" },
  });
  const { body } = await page(paper(id, paperPass(id, new Date())));
  expect(body).toContain('data-paper="216x154x2x3"');
});

test("the print page shows the event's own front", async () => {
  const { id } = await createEvent({
    hostId: SEED_HOST.uid,
    invitationVersion: 1,
  });
  await db.doc(paths.invitation(id)).set({
    kind: "simple",
    values: { title1: "Front check line" },
    envelope: true,
    version: 1,
  });
  const { body } = await page(`/prints/${id}`, await hostCookie(SEED_HOST));
  expect(body).toContain(">Front check line</p>");
});

test("a past Signature card still opens with its start times missing", async () => {
  const { id } = await createEvent({
    package: "signature",
    templateId: "olive-garden",
    date: "2020-03-01",
    concertina: {
      tinted: true,
      second: "textLocation",
      third: "notes",
      last: "reply",
      text: "Past check line",
      noteColors: false,
      hiddenEvents: [],
      times: [],
    },
  });
  const answer = await page(paper(id, paperPass(id, new Date())));
  expect(answer.status).toBe(200);
  expect(answer.body).toContain('data-paper="154x426x1x3"');
  expect(answer.body).toContain(">Past check line</span>");
});
