import { expect, test } from "vitest";
import { SEED_HOST } from "../../seed/build";
import { page } from "./fetch";
import { hostCookie, OTHER_HOST } from "./session";

/*
 * Email links (`/auth/action`) and the dashboard's confirm-your-email banner.
 * Their words are in the page's message data whether drawn or not, so the
 * checks look for markers only the drawn HTML has.
 */

const BANNER = 'id="verify-email"';
const state = (name: string) => `data-state="${name}"`;

test("the verify link opens on its Confirm card", async () => {
  const shown = await page("/auth/action?mode=verifyEmail&oobCode=x");
  expect(shown.status).toBe(200);
  expect(shown.body).toContain(state("verifyEmail"));
});

test("a link without a code says it has expired", async () => {
  const shown = await page("/auth/action?mode=verifyEmail");
  expect(shown.body).toContain(state("expired"));
});

test("an unknown mode says it has expired", async () => {
  const shown = await page("/auth/action?mode=recoverEmail&oobCode=x");
  expect(shown.body).toContain(state("expired"));
});

test("the link's language wins", async () => {
  const shown = await page("/auth/action?mode=verifyEmail&oobCode=x&lang=ro");
  expect(shown.status).toBe(307);
  expect(shown.location).toContain(
    "/ro/auth/action?mode=verifyEmail&oobCode=x&lang=ro",
  );
});

test("a host with a confirmed email sees no banner", async () => {
  const shown = await page("/dashboard", await hostCookie(SEED_HOST));
  expect(shown.body).not.toContain(BANNER);
});

test("a host whose email isn't confirmed sees the banner", async () => {
  const shown = await page("/dashboard", await hostCookie(OTHER_HOST));
  expect(shown.body).toContain(BANNER);
});

test("an English link opens in a browser that prefers Romanian", async () => {
  const link = "/auth/action?mode=verifyEmail&oobCode=x&lang=en";
  const romanian = "NEXT_LOCALE=ro";
  /* The browser's language sends it to /ro; the link's English must win from there. */
  const first = await page(link, romanian);
  expect(first.location).toContain(`/ro${link}`);
  const second = await page(`/ro${link}`, romanian);
  expect(second.location).toContain(`/en${link}`);
  /* The proxy takes `/en` off and remembers English; then the page opens. */
  const third = await page(`/en${link}`, romanian);
  expect(third.location).toContain(link);
  expect((await page(link, "NEXT_LOCALE=en")).status).toBe(200);
});
