import { expect, test, vi } from "vitest";
import {
  eventSettingsSchema,
  type EventDoc,
  type EventSettings,
} from "@/db/schemas/event";
import { writeEventSettings } from "@/db/writes/event";
import {
  CONFIRMED,
  createEvent,
  NOW,
  refusedWith,
  storedEvent,
  TEST_HOST,
  UNCONFIRMED,
} from "../helpers/events";

/*
 * Leaving Hidden needs a confirmed email. The save is given a way to ask
 * Firebase, and asks only when it is leaving Hidden.
 */

/** What Event settings sends for this card, with these changes. */
function settingsOf(
  doc: EventDoc,
  changes: Partial<EventSettings>,
): EventSettings {
  return eventSettingsSchema.parse({ ...doc, ...changes });
}

test("leaving Hidden for Public with an unconfirmed email is refused", async () => {
  const { id, doc } = await createEvent({ visibility: "hidden" });
  const input = settingsOf(doc, { visibility: "public" });
  expect(
    await refusedWith(
      writeEventSettings(TEST_HOST, id, input, NOW, UNCONFIRMED),
    ),
  ).toBe("unverified");
  const stored = await storedEvent(id);
  expect(stored.visibility).toBe("hidden");
  expect(stored.version).toBe(0);
});

test("leaving Hidden for Protected with an unconfirmed email is refused", async () => {
  const { id, doc } = await createEvent({ visibility: "hidden" });
  const input = settingsOf(doc, { visibility: "protected", password: "abcd" });
  expect(
    await refusedWith(
      writeEventSettings(TEST_HOST, id, input, NOW, UNCONFIRMED),
    ),
  ).toBe("unverified");
});

test("leaving Hidden with a confirmed email saves", async () => {
  const { id, doc } = await createEvent({ visibility: "hidden" });
  const input = settingsOf(doc, { visibility: "public" });
  expect(
    await writeEventSettings(TEST_HOST, id, input, NOW, CONFIRMED),
  ).toEqual({
    version: 1,
  });
  expect((await storedEvent(id)).visibility).toBe("public");
});

test("Public to Protected with an unconfirmed email saves", async () => {
  const { id, doc } = await createEvent({ visibility: "public" });
  const input = settingsOf(doc, { visibility: "protected", password: "abcd" });
  expect(
    await writeEventSettings(TEST_HOST, id, input, NOW, UNCONFIRMED),
  ).toEqual({
    version: 1,
  });
});

test("other changes while Hidden with an unconfirmed email save", async () => {
  const { id, doc } = await createEvent({ visibility: "hidden" });
  const input = settingsOf(doc, { title: "New title" });
  expect(
    await writeEventSettings(TEST_HOST, id, input, NOW, UNCONFIRMED),
  ).toEqual({
    version: 1,
  });
  expect((await storedEvent(id)).title).toBe("New title");
});

test("a save that isn't leaving Hidden doesn't ask about the email", async () => {
  const { id, doc } = await createEvent({ visibility: "public" });
  const ask = vi.fn(UNCONFIRMED);
  const input = settingsOf(doc, { title: "Shared and renamed" });
  await writeEventSettings(TEST_HOST, id, input, NOW, ask);
  expect(ask).not.toHaveBeenCalled();
});

test("leaving Hidden asks about the email", async () => {
  const { id, doc } = await createEvent({ visibility: "hidden" });
  const ask = vi.fn(CONFIRMED);
  const input = settingsOf(doc, { visibility: "public" });
  await writeEventSettings(TEST_HOST, id, input, NOW, ask);
  expect(ask).toHaveBeenCalled();
});
