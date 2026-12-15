import { expect, test } from "vitest";
import { page } from "./fetch";

/*
 * Making an event (`event-making.md`): Create opens to anyone and is never
 * indexed; a template's page shows the invitation, not an editor; the editor
 * on a template needs a draft.
 */

/** What the editor's strip carries and the template page doesn't. */
const EDITOR_MARK = 'aria-label="Quit editor"';

test("Create opens signed out and is not indexed", async () => {
  const { status, body } = await page("/create");
  expect(status).toBe(200);
  expect(body).toMatch(/<meta name="robots" content="noindex, nofollow"/);
});

test("a template's page has Use this template and no editor", async () => {
  const { status, body } = await page("/templates/wolf-dance");
  expect(status).toBe(200);
  expect(body).toMatch(/<button[^>]*>Use this template<\/button>/);
  expect(body).not.toContain(EDITOR_MARK);
});

test("the editor without a draft sends the host to Create with the template", async () => {
  const { status, location } = await page("/templates/wolf-dance/edit");
  expect(status).toBeGreaterThanOrEqual(300);
  expect(status).toBeLessThan(400);
  expect(location).toMatch(/\/create\?template=wolf-dance$/);
});
