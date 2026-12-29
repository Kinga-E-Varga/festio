import { Timestamp } from "firebase-admin/firestore";
import { expect, test } from "vitest";
import { db } from "@/db/admin";
import { paths } from "@/db/paths";
import { SEED_HOST } from "../../seed/build";
import { createEvent } from "../helpers/events";
import { mentions } from "../helpers/page-text";
import { guestPage, page } from "./fetch";
import { hostCookie } from "./session";

/*
 * A past event is read only (`context/current-feature.md`, Freeze): from the
 * day after it, unless frozen, its invitation opens view only and Event
 * settings have no Edit. A frozen one stays editable, past its old date too,
 * and its guest page shows only the host's note. Events of their own, read
 * by no other test.
 */

/* Drawn only by the editor (its strip's way out); the words alone ride in every page's catalog. */
const EDITOR = 'aria-label="Quit"';
/* The line as drawn, not just its words (they ride in the catalog). */
const READ_ONLY =
  "This event has happened, so its settings can no longer change.</span>";
const EDIT = 'aria-label="Edit"';
const NOTE = "We are postponing, new date soon.";

/** An event of the seed host's, its link claimed so the guest page finds it. */
async function pastEvent(frozen: boolean) {
  const made = await createEvent({
    hostId: SEED_HOST.uid,
    date: "2020-03-01",
    templateId: "wolf-dance",
    ...(frozen && {
      frozen: {
        message: NOTE,
        at: Timestamp.fromDate(new Date("2020-02-01T10:00:00Z")),
      },
    }),
  });
  await db.doc(paths.slug(made.doc.slug)).set({ eventId: made.id });
  return made;
}

test("a past event's invitation opens view only, its settings without Edit", async () => {
  const { id } = await pastEvent(false);
  const cookie = await hostCookie(SEED_HOST);

  const editor = await page(`/invitations/${id}`, cookie);
  expect(editor.status).toBe(200);
  expect(editor.body).not.toContain(EDITOR);

  const settings = await page(`/dashboard/events/${id}/details`, cookie);
  expect(settings.status).toBe(200);
  expect(settings.body).toContain(READ_ONLY);
  expect(settings.body).not.toContain(EDIT);
});

test("frozen past its old date, the editor and settings stay open", async () => {
  const { id } = await pastEvent(true);
  const cookie = await hostCookie(SEED_HOST);

  const editor = await page(`/invitations/${id}`, cookie);
  expect(editor.status).toBe(200);
  expect(editor.body).toContain(EDITOR);

  const settings = await page(`/dashboard/events/${id}/details`, cookie);
  expect(settings.body).not.toContain(READ_ONLY);
  expect(settings.body).toContain(EDIT);
});

test("a frozen event's guest page shows the host's note alone", async () => {
  const { doc } = await pastEvent(true);
  const { status, body } = await guestPage(doc.slug);
  expect(status).toBe(200);
  expect(mentions(body, NOTE)).toBe(true);
  /* No reply form behind it. */
  expect(body).not.toContain("<form");
});

test("a past event's print page is locked, an open one's isn't", async () => {
  const LOCKED =
    "This event has happened, so the card can no longer change. You can still download it.</span>";
  const FIELDS = '<fieldset disabled=""';
  const cookie = await hostCookie(SEED_HOST);
  const open = await createEvent({ hostId: SEED_HOST.uid });
  const strip = { package: "signature", templateId: "olive-garden" } as const;
  const past = [
    await pastEvent(false),
    await createEvent({
      hostId: SEED_HOST.uid,
      date: "2020-03-01",
      ...strip,
    }),
  ];

  for (const { id } of past) {
    const { body } = await page(`/prints/${id}`, cookie);
    expect(body).toContain(LOCKED);
    expect(body).toContain(FIELDS);
  }
  const { body } = await page(`/prints/${open.id}`, cookie);
  expect(body).not.toContain(LOCKED);
  expect(body).not.toContain(FIELDS);
});
