import { beforeAll, expect, test } from "vitest";
import { Timestamp } from "firebase-admin/firestore";
import { auth, db } from "@/db/admin";
import { countDbUse, NO_DB_COUNT as NONE, takeDbCount } from "@/db/count";
import { paths } from "@/db/paths";
import { writeEmailVerified } from "@/db/writes/user";
import { newId } from "@/lib/id";

/* The `users` card's flag: set once, from the first time Firebase says the email is confirmed. */

beforeAll(() => countDbUse(db, auth));

/** A host's card, with or without the flag, written before counting starts. */
async function hostCard(emailVerified?: true): Promise<string> {
  const uid = `host-${newId()}`;
  await db.doc(paths.user(uid)).set({
    name: "Ana",
    language: "ro",
    joinedAt: Timestamp.fromDate(new Date("2026-01-01T00:00:00Z")),
    terms: {
      version: "2026-01",
      acceptedAt: Timestamp.fromDate(new Date("2026-01-01T00:00:00Z")),
    },
    ...(emailVerified && { emailVerified }),
  });
  takeDbCount();
  return uid;
}

test("a host's first confirmed email sets the flag on their card", async () => {
  const uid = await hostCard();
  await writeEmailVerified(uid);
  const card = (await db.doc(paths.user(uid)).get()).data();
  expect(card?.emailVerified).toBe(true);
  expect(card?.name).toBe("Ana");
  expect(card?.language).toBe("ro");
  expect(card?.terms.version).toBe("2026-01");
});

test("a flag already set costs one read and no write", async () => {
  const uid = await hostCard(true);
  await writeEmailVerified(uid);
  expect(takeDbCount()).toEqual({ ...NONE, reads: 1 });
});

test("a card without the flag costs one read and one write", async () => {
  const uid = await hostCard();
  await writeEmailVerified(uid);
  expect(takeDbCount()).toEqual({ ...NONE, reads: 1, writes: 1 });
});

test("a host with no card gets none made, and nothing is written", async () => {
  const uid = `host-${newId()}`;
  takeDbCount();
  await writeEmailVerified(uid);
  expect(takeDbCount()).toEqual({ ...NONE, reads: 1 });
  expect((await db.doc(paths.user(uid)).get()).exists).toBe(false);
});
