import { randomUUID } from "node:crypto";
import { beforeAll, expect, test } from "vitest";
import { db, storage } from "@/db/admin";
import { paths } from "@/db/paths";
import { closeEvent } from "@/db/writes/delete-event";
import { SEED_HOST } from "../../seed/build";
import { mentions } from "../helpers/page-text";
import { photoBytes } from "../helpers/uploads";
import { seedEvent } from "../helpers/seed";
import { guestPage, page } from "./fetch";
import { hostCookie, OTHER_HOST } from "./session";

/*
 * A deleted event's pages (`context/current-feature.md`): the guest data
 * goes, the invitation stays for the host alone, view only; with it deleted
 * too, the Overview still shows the event's name and dates.
 */

/* Read by no other page test: its guest data is deleted here. */
const KEPT = seedEvent("majorat-ana");
/* Seed: deleted before the invitation was kept, so none is. */
const GONE = seedEvent("cumetrie-luca");
const KEPT_TEXT = "Keepsake check line";

beforeAll(async () => {
  await db
    .doc(paths.event(KEPT.id))
    .update({ templateId: "wolf-dance", invitationVersion: 1 });
  await db.doc(paths.invitation(KEPT.id)).set({
    kind: "simple",
    values: { title1: KEPT_TEXT },
    envelope: true,
    version: 1,
  });
  await closeEvent(KEPT.id, new Date());
});

test("a kept invitation opens from the dashboard", async () => {
  const cookie = await hostCookie(SEED_HOST);
  const overview = await page(`/dashboard/events/${KEPT.id}`, cookie);
  expect(overview.status).toBe(200);
  expect(mentions(overview.body, KEPT.event.title)).toBe(true);
  /* Words are in the page's message catalog anyway: the link is what is drawn. */
  expect(overview.body).toContain(`href="/invitations/${KEPT.id}"`);

  const view = await page(`/invitations/${KEPT.id}`, cookie);
  expect(view.status).toBe(200);
  expect(mentions(view.body, KEPT_TEXT)).toBe(true);
  expect(view.body).toContain(`href="/dashboard/events/${KEPT.id}"`);

  expect((await page(`/prints/${KEPT.id}`, cookie)).status).toBe(200);
});

test("a kept invitation is never at its link", async () => {
  const { body } = await guestPage(KEPT.event.slug);
  expect(mentions(body, KEPT_TEXT)).toBe(false);
  expect(body).toContain("This invitation is no longer available.");
});

test("a deleted event without its invitation shows only its facts", async () => {
  const cookie = await hostCookie(SEED_HOST);
  const overview = await page(`/dashboard/events/${GONE.id}`, cookie);
  expect(overview.status).toBe(200);
  expect(mentions(overview.body, GONE.event.title)).toBe(true);
  expect(overview.body).not.toContain(`href="/invitations/${GONE.id}"`);
  expect(overview.body).not.toContain(`href="/prints/${GONE.id}"`);
  for (const path of [`/invitations/${GONE.id}`, `/prints/${GONE.id}`]) {
    const { status, location } = await page(path, cookie);
    expect([302, 303, 307, 308], path).toContain(status);
    expect(location, path).toMatch(/\/dashboard$/);
  }
});

test("a deleted event's guest list goes Home", async () => {
  const cookie = await hostCookie(SEED_HOST);
  const { status, location } = await page(
    `/dashboard/events/${KEPT.id}/guests`,
    cookie,
  );
  expect([302, 303, 307, 308]).toContain(status);
  expect(location).toMatch(/\/dashboard$/);
});

test("a closed event's photos are its host's alone", async () => {
  /* Kept with the invitation, but no longer anyone's who saved the address. */
  const uuid = randomUUID();
  await storage
    .bucket()
    .file(`events/${KEPT.id}/${uuid}`)
    .save(photoBytes("webp", 100), { contentType: "image/webp" });
  const path = `/api/photos/${KEPT.id}/${uuid}`;

  expect((await page(path)).status).toBe(404);
  expect((await page(path, await hostCookie(OTHER_HOST))).status).toBe(404);
  const own = await page(path, await hostCookie(SEED_HOST));
  expect(own.status).toBe(200);
  expect(own.headers["cache-control"]).toBe("private, max-age=86400");
  /* next/image fetches it without the host's cookie: no copy for anyone. */
  const copy = await page(
    `/_next/image?url=${encodeURIComponent(path)}&w=640&q=75`,
    await hostCookie(SEED_HOST),
  );
  expect(copy.status).not.toBe(200);
});

test("a closed modular keepsake draws its photos straight, with the host's cookie", async () => {
  /* A copy of the seed's modular event, its cover a photo cover, then closed. */
  const id = `keepsake-modular-${randomUUID()}`;
  const source = seedEvent("revelion");
  const card = (await db.doc(paths.event(source.id)).get()).data();
  const invitation = (await db.doc(paths.invitation(source.id)).get()).data();
  if (!card || !invitation) throw new Error("No seeded modular event");
  const photo = `events/${id}/${randomUUID()}`;
  await storage
    .bucket()
    .file(photo)
    .save(photoBytes("webp", 100), { contentType: "image/webp" });
  await db
    .doc(paths.event(id))
    .set({ ...card, slug: `keepsake-${randomUUID().slice(0, 8)}` });
  await db.doc(paths.invitation(id)).set({
    ...invitation,
    sections: invitation.sections.map(
      (entry: { section: string; variant: string; on: boolean }) =>
        entry.section === "cover" ? { ...entry, variant: "11" } : entry,
    ),
    values: {
      ...invitation.values,
      cover: { ...invitation.values.cover, photo },
    },
  });
  await closeEvent(id, new Date());

  const direct = `src="/api/photos/${photo.slice("events/".length)}"`;
  const cookie = await hostCookie(SEED_HOST);
  for (const path of [`/invitations/${id}`, `/dashboard/events/${id}`]) {
    const { status, body } = await page(path, cookie);
    expect(status, path).toBe(200);
    expect(body, path).toContain(direct);
    expect(body, path).not.toContain("/_next/image?url=%2Fapi%2Fphotos");
  }
});
