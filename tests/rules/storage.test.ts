import {
  assertFails,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { deleteObject, getBytes, ref, uploadBytes } from "firebase/storage";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";
import { seed, startEnvironment } from "./setup";

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await startEnvironment();
});
beforeEach(async () => {
  await seed(env);
});
afterAll(async () => {
  await env.cleanup();
});

const hostA = () => env.authenticatedContext("hostA").storage();
const hostB = () => env.authenticatedContext("hostB").storage();
const out = () => env.unauthenticatedContext().storage();

/** An upload of an exact number of bytes. */
const upload = (
  storage: ReturnType<typeof hostA>,
  path: string,
  bytes: number,
  contentType = "image/webp",
) => uploadBytes(ref(storage, path), new Uint8Array(bytes), { contentType });

/** Photos go through the server (Admin SDK, rules skipped): the browser gets nothing. */
describe("Storage rules", () => {
  it("S1 the event's host cannot upload", async () => {
    await assertFails(upload(hostA(), "events/e1/a.webp", 100));
  });

  it("S2 the host cannot read or delete a photo", async () => {
    await assertFails(getBytes(ref(hostA(), "events/e1/old.webp")));
    await assertFails(deleteObject(ref(hostA(), "events/e1/old.webp")));
  });

  it("S3 another host and a signed-out visitor get nothing", async () => {
    for (const who of [hostB, out]) {
      await assertFails(upload(who(), "events/e1/a.webp", 100));
      await assertFails(getBytes(ref(who(), "events/e1/old.webp")));
      await assertFails(deleteObject(ref(who(), "events/e1/old.webp")));
    }
  });

  it("S4 nothing outside events/ is open", async () => {
    for (const who of [hostA, hostB, out]) {
      await assertFails(upload(who(), "other/a.webp", 100));
      await assertFails(getBytes(ref(who(), "other/a.webp")));
    }
  });
});
