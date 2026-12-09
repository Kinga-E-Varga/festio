import { Timestamp } from "firebase-admin/firestore";
import { expect, test } from "vitest";
import { auth, db } from "@/db/admin";
import { paths } from "@/db/paths";
import { SEED_HOST } from "../../seed/build";
import { guestPage, page } from "./fetch";
import { hostCookie } from "./session";

/*
 * What a dead session or a deleted account's link shows. Expected results
 * from the account deletion spec.
 */

const GONE_HOST = {
  uid: "host-gone",
  email: "gone@festio.test",
  password: "festio-gone",
  name: "Gone",
};

test("a deleted account's copied cookie goes to sign-in", async () => {
  const cookie = await hostCookie(GONE_HOST);
  /* What a finished deletion leaves: no card, no login; the cookie still parses. */
  await db.doc(paths.user(GONE_HOST.uid)).delete();
  await auth.deleteUser(GONE_HOST.uid);
  const dashboard = await page("/dashboard", cookie);
  expect(dashboard.location).toContain("/sign-in");
  /* The landing page draws the signed-out bar: its Sign in link, not the host's. */
  const landing = await page("/", cookie);
  expect(landing.status).toBe(200);
  expect(landing.body).toContain('href="/sign-in"');
});

test("a deleted account's link is no longer available", async () => {
  const slug = "gone-account-link";
  const year = Timestamp.fromMillis(Date.now() + 365 * 24 * 60 * 60 * 1000);
  await db
    .doc(paths.slug(slug))
    .set({ eventId: "event-without-card", blockedUntil: year });
  const { body } = await guestPage(slug);
  expect(body.match(/<h1[^>]*>(.*?)<\/h1>/)?.[1]).toBe(
    "This invitation is no longer available.",
  );
});

test("Settings shows the account deletion to its host", async () => {
  const { status, body } = await page(
    "/dashboard/settings",
    await hostCookie(SEED_HOST),
  );
  expect(status).toBe(200);
  /* A row's title as shown, not the catalog the page's data carries. */
  const titles = [...body.matchAll(/<h3[^>]*>(.*?)<\/h3>/g)].map((m) => m[1]);
  expect(titles).toContain("Delete everything");
});

test("upcoming events block the deletion: listed, and no Delete account button", async () => {
  /* The seed host has events still to come, not cancelled. */
  const { body } = await page(
    "/dashboard/settings",
    await hostCookie(SEED_HOST),
  );
  expect(body).toContain("Cancel them first, or wait until they have passed");
  expect(body).toMatch(/href="\/dashboard\/events\/[^"]+\/details"/);
  const buttons = [...body.matchAll(/<button[^>]*>([\s\S]*?)<\/button>/g)].map(
    (m) => m[1],
  );
  expect(buttons.some((label) => label.includes("Delete account"))).toBe(false);
});
