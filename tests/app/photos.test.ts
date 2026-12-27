import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { storage } from "@/db/admin";
import { PHOTO_MAX_MB } from "@/lib/config";
import { SEED_HOST } from "../../seed/build";
import { photoBytes } from "../helpers/uploads";
import { seedEvent } from "../helpers/seed";
import { APP_URL } from "./global";
import { inviteHost, page } from "./fetch";
import { hostCookie, OTHER_HOST } from "./session";

/* The photo routes: the host's upload at Save, and a stored photo read back. */

const MB = 1048576;
const EVENT = seedEvent("maria-andrei");

/** The upload form as the editor sends it. */
function form(eventId: string, size = 100): FormData {
  const data = new FormData();
  data.set("event", eventId);
  data.set(
    "photo",
    new Blob([new Uint8Array(photoBytes("webp", size))], {
      type: "image/webp",
    }),
    "photo.webp",
  );
  return data;
}

test("an upload signed out is 401", async () => {
  const answer = await fetch(`${APP_URL}/api/photos`, {
    method: "POST",
    body: form(EVENT.id),
  });
  expect(answer.status).toBe(401);
  expect(await answer.json()).toEqual({ error: "notFound" });
});

test("an upload to another host's event is 404", async () => {
  expect(SEED_HOST.uid).not.toBe(OTHER_HOST.uid);
  const answer = await fetch(`${APP_URL}/api/photos`, {
    method: "POST",
    headers: { Cookie: await hostCookie(OTHER_HOST) },
    body: form(EVENT.id),
  });
  expect(answer.status).toBe(404);
  expect(await answer.json()).toEqual({ error: "notFound" });
});

test("an upload far over the size limit is 413", async () => {
  const answer = await fetch(`${APP_URL}/api/photos`, {
    method: "POST",
    headers: { Cookie: await hostCookie(SEED_HOST) },
    body: form(EVENT.id, (PHOTO_MAX_MB + 1) * MB),
  });
  expect(answer.status).toBe(413);
  expect(await answer.json()).toEqual({ error: "invalid" });
});

test("an upload names one event, never a path", async () => {
  for (const event of ["", "x/replies/y"]) {
    const answer = await fetch(`${APP_URL}/api/photos`, {
      method: "POST",
      headers: { Cookie: await hostCookie(SEED_HOST) },
      body: form(event),
    });
    expect(answer.status).toBe(400);
    expect(await answer.json()).toEqual({ error: "invalid" });
  }
});

test("a Signature event still saved on a simple template takes a photo, a Free one doesn't", async () => {
  const upload = async (eventId: string) =>
    fetch(`${APP_URL}/api/photos`, {
      method: "POST",
      headers: { Cookie: await hostCookie(SEED_HOST) },
      body: form(eventId),
    });
  expect(EVENT.event.templateId).toBe("wolf-dance");
  const signature = await upload(EVENT.id);
  expect(await signature.json()).toEqual({
    path: expect.stringMatching(/^events\/maria-andrei\/[0-9a-f-]{36}$/),
  });
  expect(signature.status).toBe(200);
  const free = await upload("aniversare-50");
  expect(free.status).toBe(403);
  expect(await free.json()).toEqual({ error: "notAllowed" });
});

test("a stored photo is served with its type, cached for a day", async () => {
  const uuid = randomUUID();
  await storage
    .bucket()
    .file(`events/${EVENT.id}/${uuid}`)
    .save(photoBytes("webp", 100), { contentType: "image/webp" });
  const host = inviteHost(EVENT.event.slug);
  const answer = await page(`/api/photos/${EVENT.id}/${uuid}`, undefined, host);
  expect(answer.status).toBe(200);
  expect(answer.headers["content-type"]).toBe("image/webp");
  expect(answer.headers["cache-control"]).toBe("public, max-age=86400");
  expect(answer.headers["x-robots-tag"]).toBe("noindex");
  expect(answer.headers["x-content-type-options"]).toBe("nosniff");
  const missing = await page(
    `/api/photos/${EVENT.id}/${randomUUID()}`,
    undefined,
    host,
  );
  expect(missing.status).toBe(404);
});

test("next/image's copy of a photo is noindex, cached a day", async () => {
  const uuid = randomUUID();
  await storage
    .bucket()
    .file(`events/${EVENT.id}/${uuid}`)
    .save(readFileSync("public/modular/samples/our-story.jpg"), {
      contentType: "image/jpeg",
    });
  const url = encodeURIComponent(`/api/photos/${EVENT.id}/${uuid}`);
  const answer = await page(
    `/_next/image?url=${url}&w=640&q=75`,
    undefined,
    inviteHost(EVENT.event.slug),
  );
  expect(answer.status).toBe(200);
  expect(answer.headers["x-robots-tag"]).toBe("noindex");
  expect(answer.headers["cache-control"]).toContain("max-age=86400");
});

test("a path that isn't a photo's is 404", async () => {
  for (const photo of ["..%2F..%2Fx", "not-a-uuid"]) {
    const answer = await page(`/api/photos/${EVENT.id}/${photo}`);
    expect(answer.status).toBe(404);
  }
});
