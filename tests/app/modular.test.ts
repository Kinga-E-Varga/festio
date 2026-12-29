import { readFileSync } from "node:fs";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { afterEach, beforeAll, expect, test } from "vitest";
import { db } from "@/db/admin";
import { paths } from "@/db/paths";
import en from "../../messages/en.json";
import { SEED_HOST } from "../../seed/build";
import { guestInput } from "../helpers/events";
import { mentions } from "../helpers/page-text";
import { seedEvent } from "../helpers/seed";
import { action, guestPage, inviteHost, page } from "./fetch";
import { hostCookie } from "./session";

/*
 * A modular event's guest link (`context/current-feature.md`). The seed's
 * `revelion` has a saved Olive Garden card: the hosts' names on the cover,
 * People switched off with a draft heading. Seeded Hidden, made Public here.
 */

const MODULAR = seedEvent("revelion");
const SLUG = MODULAR.event.slug;
const CARD = db.doc(paths.event(MODULAR.id));
const NAMES = ["Ioana", "Radu"];
const DRAFT = "Doar o ciornă ascunsă";
const PASSWORD = "festio1";
const FREEZE_MESSAGE = "Sorry, the party is off.";
/* One of the editor's samples (`DEFAULTS`, the cover's details): editor-only. */
const SAMPLE = "Villa Cassis";

/** The text of every script the page loads, read from the test build. */
function scriptsOf(body: string): string {
  const files = [...body.matchAll(/\/_next\/static\/chunks\/([\w.-]+\.js)/g)];
  expect(files.length).toBeGreaterThan(0);
  return files
    .map(([, file]) => readFileSync(`.next-test/static/chunks/${file}`, "utf8"))
    .join("\n");
}

beforeAll(async () => {
  await CARD.update({ visibility: "public" });
});

/* Each test starts from the Public, not frozen event. */
afterEach(async () => {
  await CARD.update({
    visibility: "public",
    password: FieldValue.delete(),
    frozen: FieldValue.delete(),
  });
});

test("a modular link opens its invitation", async () => {
  const { status, body } = await guestPage(SLUG);
  expect(status).toBe(200);
  for (const name of NAMES) expect(mentions(body, name), name).toBe(true);
});

test("a modular event's print page has its own cover, words and link", async () => {
  await CARD.update({ visibility: "protected", password: PASSWORD });
  const { status, body } = await page(
    `/prints/${MODULAR.id}`,
    await hostCookie(SEED_HOST),
  );
  expect(status).toBe(200);
  /* The drawn card alone, not the page's data. The cover's names, a location, on it from the start, the address and the password under it. */
  const card = body.slice(
    body.indexOf('class="strip-cover"'),
    body.indexOf('class="strip-measure"'),
  );
  for (const words of [...NAMES, "Chapelle Saint-Clair", SLUG, PASSWORD]) {
    expect(mentions(card, words), words).toBe(true);
  }
  /* A section that is off isn't printed. */
  expect(mentions(body, DRAFT)).toBe(false);
});

test("an off section's content never reaches the guest", async () => {
  const { status, body } = await guestPage(SLUG);
  expect(status).toBe(200);
  expect(mentions(body, DRAFT)).toBe(false);
});

test("the guest page's scripts carry none of the editor's samples", async () => {
  const { status, body } = await guestPage(SLUG);
  expect(status).toBe(200);
  expect(scriptsOf(body)).not.toContain(SAMPLE);
});

test("a Protected modular link shows only the password page", async () => {
  await CARD.update({ visibility: "protected", password: PASSWORD });
  const { status, body } = await guestPage(SLUG);
  expect(status).toBe(200);
  expect(mentions(body, en.Rsvp.passwordTitle)).toBe(true);
  for (const name of NAMES) expect(mentions(body, name), name).toBe(false);
  expect(mentions(body, "Revelion 2027")).toBe(false);
});

test("a frozen modular link shows only the host's message", async () => {
  await CARD.update({
    frozen: { message: FREEZE_MESSAGE, at: Timestamp.now() },
  });
  const { status, body } = await guestPage(SLUG);
  expect(status).toBe(200);
  expect(mentions(body, FREEZE_MESSAGE)).toBe(true);
  for (const name of NAMES) expect(mentions(body, name), name).toBe(false);
});

test("a Hidden modular link is not found", async () => {
  await CARD.update({ visibility: "hidden" });
  expect((await guestPage(SLUG)).status).toBe(404);
});

test("a guest's reply on a modular event's link is saved", async () => {
  const input = guestInput(["Modular Guest"]);
  const { status, body } = await action("src/actions/guest.ts", "sendReply", {
    path: "/",
    host: inviteHost(SLUG),
    args: [SLUG, input],
  });
  expect(status).toBe(200);
  expect(body).toContain('"success":true');
  expect((await db.doc(paths.reply(MODULAR.id, input.id)).get()).exists).toBe(
    true,
  );
});
