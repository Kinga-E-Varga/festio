import { randomUUID } from "node:crypto";
import { expect, test, vi } from "vitest";
import { db } from "@/db/admin";
import { paths } from "@/db/paths";
import { templateCountSchema } from "@/db/schemas/template-count";
import { deleteOwnAccount } from "@/db/writes/account";
import {
  deleteOwnEvent,
  deleteOwnEventData,
  deleteWholeEvent,
} from "@/db/writes/delete-event";
import { createEvent, NOW, TEST_HOST } from "../helpers/events";
import { newHost } from "../helpers/hosts";

/*
 * The template statistics: a deleted event takes its template's name with
 * it, so its deletion adds one to that template's counter, once. Each test
 * has its own template id, so they never share a counter.
 */

const PAST = "2029-01-09";
const template = () => `t-${randomUUID()}`;

async function counter(templateId: string) {
  const card = (await db.doc(paths.templateCount(templateId)).get()).data();
  /* Strict: anything stored beside the number fails. */
  return card && templateCountSchema.strict().parse(card);
}

test("each deleted event adds one to its template, and nothing else is stored", async () => {
  const templateId = template();
  for (let index = 0; index < 2; index += 1) {
    const { id } = await createEvent({ templateId, date: PAST });
    await deleteOwnEvent(TEST_HOST, id, NOW);
  }
  expect(await counter(templateId)).toEqual({ deleted: 2 });
});

test("deleting the guest data alone counts nothing: the event still names its template", async () => {
  const templateId = template();
  const { id } = await createEvent({ templateId, date: PAST });
  await deleteOwnEventData(TEST_HOST, id, NOW);
  expect(await counter(templateId)).toBeUndefined();
});

test("an account's events are each counted with it", async () => {
  const [one, other] = [template(), template()];
  const uid = await newHost();
  await createEvent({ hostId: uid, templateId: one, date: PAST });
  await createEvent({ hostId: uid, templateId: one, date: PAST });
  await createEvent({ hostId: uid, templateId: other, date: PAST });
  await deleteOwnAccount(uid, NOW);
  expect(await counter(one)).toEqual({ deleted: 2 });
  expect(await counter(other)).toEqual({ deleted: 1 });
});

test("a deletion stopped halfway and run again counts once", async () => {
  const templateId = template();
  const { id } = await createEvent({ templateId, date: PAST });
  await db.doc(paths.invitation(id)).set({ kind: "simple" });
  /* Its guest data goes first, so the stop below lands in the whole deletion. */
  await deleteOwnEventData(TEST_HOST, id, NOW);
  const spy = vi
    .spyOn(db, "recursiveDelete")
    .mockRejectedValue(new Error("stopped"));
  try {
    await expect(deleteOwnEvent(TEST_HOST, id, NOW)).rejects.toThrow();
  } finally {
    spy.mockRestore();
  }
  expect(await counter(templateId)).toBeUndefined();
  await deleteOwnEvent(TEST_HOST, id, NOW);
  expect(await counter(templateId)).toEqual({ deleted: 1 });
  expect((await db.doc(paths.event(id)).get()).exists).toBe(false);
  expect((await db.doc(paths.invitation(id)).get()).exists).toBe(false);
});

test("two deletions of one event at once, and one more after, count once", async () => {
  const templateId = template();
  const { id } = await createEvent({ templateId, date: PAST });
  await Promise.all([
    deleteWholeEvent(id, null, NOW),
    deleteWholeEvent(id, null, NOW),
  ]);
  await deleteWholeEvent(id, null, NOW);
  expect(await counter(templateId)).toEqual({ deleted: 1 });
});

test("an event that never had a template is deleted without a count", async () => {
  const { id } = await createEvent({ date: PAST, templateId: undefined });
  await deleteOwnEvent(TEST_HOST, id, NOW);
  expect((await db.doc(paths.event(id)).get()).exists).toBe(false);
  expect(await counter("undefined")).toBeUndefined();
});
