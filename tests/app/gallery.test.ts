import { expect, test } from "vitest";
import { page } from "./fetch";

/*
 * The template gallery (`template-gallery.md`): open to anyone, every
 * template on it, and an address with a filter value it doesn't know still
 * shows the page.
 */

const NAMES = ["Coastal Fun", "Olive Garden", "Wolf Dance"];

test("signed out, every template is on the gallery", async () => {
  const { status, body } = await page("/templates");
  expect(status).toBe(200);
  for (const name of NAMES) expect(body).toContain(name);
});

test("in the host's other languages too", async () => {
  const { status, body } = await page("/ro/templates");
  expect(status).toBe(200);
  expect(body).toContain("Olive Garden");
});

/* The cards the page shows: one link each to its template's page. */
const IDS = ["coastal-fun", "olive-garden", "wolf-dance"];
const cardsIn = (body: string) =>
  IDS.filter((id) => body.includes(`href="/templates/${id}"`));

test("a filter leaves only its cards", async () => {
  const { body } = await page("/templates?package=free");
  expect(cardsIn(body)).toEqual(["wolf-dance"]);
});

test("a filter value it doesn't know is ignored: every card still shows", async () => {
  const { status, body } = await page(
    "/templates?kind=graduation&package=cheap",
  );
  expect(status).toBe(200);
  expect(cardsIn(body)).toEqual(IDS);
});
