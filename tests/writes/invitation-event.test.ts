import { expect, test } from "vitest";
import { db } from "@/db/admin";
import { paths } from "@/db/paths";
import { keptSchema } from "@/db/schemas/invitation";
import { writeInvitation } from "@/db/writes/invitation";

/** A card as kept: without its version. */
const KEPT_CARD = keptSchema.shape.card;
import { createEvent, refusedWith, TEST_HOST } from "../helpers/events";

const card = async () => ({
  kind: "simple" as const,
  values: {},
  envelope: true,
  opening: "slide" as const,
  version: 0,
});

async function language(eventId: string) {
  return (await db.doc(paths.event(eventId)).get()).data()?.language;
}

test("the invitation's Save keeps the language it was edited in", async () => {
  const { id } = await createEvent({ language: "en" });
  await writeInvitation(TEST_HOST, id, card, { language: "hu" });
  expect(await language(id)).toBe("hu");
});

test("a Save without a language leaves the event's as it was", async () => {
  const { id } = await createEvent({ language: "ro" });
  await writeInvitation(TEST_HOST, id, card);
  expect(await language(id)).toBe("ro");
});

test("a Save with another template moves the event to it", async () => {
  const { id } = await createEvent({ templateId: "wolf-dance" });
  await writeInvitation(TEST_HOST, id, card, { templateId: "other-card" });
  const event = (await db.doc(paths.event(id)).get()).data();
  expect(event?.templateId).toBe("other-card");
});

const website = async () => ({
  kind: "modular" as const,
  palette: "p",
  fontPair: "f",
  pattern: null,
  corners: "c",
  envelope: true,
  sections: [],
  values: { cover: { names: "A & B" } },
  version: 1,
});

async function stored(eventId: string) {
  return (await db.doc(paths.invitation(eventId)).get()).data();
}

test("a Save to the other type keeps the card it replaced, with its template", async () => {
  const { id } = await createEvent({ templateId: "wolf-dance" });
  await writeInvitation(TEST_HOST, id, async () => ({
    ...(await card()),
    values: { name1: "Ana" },
  }));
  await writeInvitation(TEST_HOST, id, website, { templateId: "olive-garden" });
  const saved = await stored(id);
  expect(saved?.kind).toBe("modular");
  expect(saved?.kept?.templateId).toBe("wolf-dance");
  expect(saved?.kept?.card.values).toEqual({ name1: "Ana" });
});

test("a Save of the same type carries the kept card on; switching back swaps them", async () => {
  const { id } = await createEvent({ templateId: "wolf-dance" });
  await writeInvitation(TEST_HOST, id, async () => ({
    ...(await card()),
    values: { name1: "Ana" },
  }));
  await writeInvitation(TEST_HOST, id, website, { templateId: "olive-garden" });
  await writeInvitation(TEST_HOST, id, async () => ({
    ...(await website()),
    version: 2,
  }));
  expect((await stored(id))?.kept?.card.values).toEqual({ name1: "Ana" });

  await writeInvitation(
    TEST_HOST,
    id,
    async () => ({ ...(await card()), values: { name1: "Ana" }, version: 3 }),
    { templateId: "wolf-dance" },
  );
  const saved = await stored(id);
  expect(saved?.kind).toBe("simple");
  expect(saved?.kept?.templateId).toBe("olive-garden");
  expect(saved?.kept?.card.kind).toBe("modular");
});

test("a card sent with its own kept one doesn't replace what the server keeps", async () => {
  const { id } = await createEvent({ templateId: "wolf-dance" });
  await writeInvitation(TEST_HOST, id, async () => ({
    ...(await card()),
    values: { name1: "Ana" },
  }));
  await writeInvitation(TEST_HOST, id, website, { templateId: "olive-garden" });
  await writeInvitation(TEST_HOST, id, async () => ({
    ...(await website()),
    version: 2,
    kept: {
      templateId: "coastal-fun",
      card: { ...(await card()), values: { name1: "Mallory" } },
    },
  }));
  const saved = await stored(id);
  expect(saved?.kept?.templateId).toBe("wolf-dance");
  expect(saved?.kept?.card.values).toEqual({ name1: "Ana" });
});

test("a Save can send the other type's card too: it is kept", async () => {
  const { id } = await createEvent({ templateId: "wolf-dance" });
  const site = KEPT_CARD.parse(await website());
  await writeInvitation(TEST_HOST, id, card, {
    kept: { templateId: "olive-garden", card: site },
  });
  const saved = await stored(id);
  expect(saved?.kind).toBe("simple");
  expect(saved?.kept?.templateId).toBe("olive-garden");
  expect(saved?.kept?.card.values).toEqual({ cover: { names: "A & B" } });
});

test("a kept card of the card's own type, or with another event's photo, is refused", async () => {
  const { id } = await createEvent({ templateId: "wolf-dance" });
  const same = KEPT_CARD.parse(await card());
  expect(
    await refusedWith(
      writeInvitation(TEST_HOST, id, card, {
        kept: { templateId: "wolf-dance", card: same },
      }),
    ),
  ).toBe("invalid");
  const foreign = KEPT_CARD.parse({
    ...(await website()),
    values: {
      cover: {
        photo: "events/someone-else/00000000-0000-4000-8000-000000000000",
      },
    },
  });
  expect(
    await refusedWith(
      writeInvitation(TEST_HOST, id, card, {
        kept: { templateId: "olive-garden", card: foreign },
      }),
    ),
  ).toBe("invalid");
});

test("a kept card is stored with the language it was written in, whatever the event moves to", async () => {
  const { id } = await createEvent({
    templateId: "wolf-dance",
    language: "en",
  });
  await writeInvitation(TEST_HOST, id, card);
  await writeInvitation(TEST_HOST, id, website, {
    templateId: "olive-garden",
    language: "hu",
  });
  expect((await stored(id))?.kept?.language).toBe("en");
  await writeInvitation(
    TEST_HOST,
    id,
    async () => ({ ...(await website()), version: 2 }),
    { language: "ro" },
  );
  expect((await stored(id))?.kept?.language).toBe("en");
  expect(await language(id)).toBe("ro");
});
