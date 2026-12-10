import { Timestamp } from "firebase-admin/firestore";
import { expect, test } from "vitest";
import { db } from "@/db/admin";
import { paths } from "@/db/paths";
import { createEvent } from "../helpers/events";
import { mentions } from "../helpers/page-text";
import { seedEvent } from "../helpers/seed";
import { guestPage, inviteHost, page } from "./fetch";

/*
 * Invitations must never be indexed: every answer on an invitation
 * subdomain carries the header, not only the page's meta tag
 * (`context/project-overview.md`, Security).
 */

const NOINDEX = "noindex, nofollow";
const PUBLIC = seedEvent("cumetrie-luca");
const PROTECTED = seedEvent("maria-andrei");
/* The Protected invitation's own words: on the page only once unlocked. */
const PROTECTED_TEXT = "sărbătoriți nunta noastră";
const CANCEL_MESSAGE = "Postponed until spring.";

test("an invitation carries the noindex header", async () => {
  const { status, headers } = await guestPage(PUBLIC.event.slug);
  expect(status).toBe(200);
  expect(headers["x-robots-tag"]).toBe(NOINDEX);
});

test("the password screen carries the noindex header", async () => {
  const { status, body, headers } = await guestPage(PROTECTED.event.slug);
  expect(status).toBe(200);
  expect(mentions(body, PROTECTED_TEXT)).toBe(false);
  expect(headers["x-robots-tag"]).toBe(NOINDEX);
});

test("a cancelled invitation carries the noindex header", async () => {
  const { id, doc } = await createEvent({
    cancelled: { message: CANCEL_MESSAGE, at: Timestamp.now() },
  });
  await db.doc(paths.slug(doc.slug)).set({ eventId: id });
  const { status, body, headers } = await guestPage(doc.slug);
  expect(status).toBe(200);
  expect(mentions(body, CANCEL_MESSAGE)).toBe(true);
  expect(headers["x-robots-tag"]).toBe(NOINDEX);
});

test("an unknown link's 404 carries the noindex header", async () => {
  const { status, headers } = await guestPage("no-such-invitation-here");
  expect(status).toBe(404);
  expect(headers["x-robots-tag"]).toBe(NOINDEX);
});

test("another path on a subdomain carries the noindex header", async () => {
  const { status, headers } = await page(
    "/dashboard",
    undefined,
    inviteHost(PUBLIC.event.slug),
  );
  expect(status).toBe(404);
  expect(headers["x-robots-tag"]).toBe(NOINDEX);
});

test("the host app carries no noindex header", async () => {
  const { status, headers } = await page("/sign-in");
  expect(status).toBe(200);
  expect(headers["x-robots-tag"]).toBeUndefined();
});
