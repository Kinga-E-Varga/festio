import { randomUUID } from "node:crypto";
import { Timestamp } from "firebase-admin/firestore";
import { expect, test } from "vitest";
import { db, storage } from "@/db/admin";
import { paths } from "@/db/paths";
import { keptSchema, type InvitationDoc } from "@/db/schemas/invitation";
import { writeInvitation } from "@/db/writes/invitation";
import { loadPhoto } from "@/db/reads/photos";
import { deleteUnusedPhotos, writePhoto } from "@/db/writes/photos";
import { isPhotoPath, photoFolder } from "@/lib/photos";
import { createEvent, NOW, refusedWith, TEST_HOST } from "../helpers/events";
import { photoBytes, upload, uploaded } from "../helpers/uploads";

const MODULAR = () => Promise.resolve(true);
const MB = 1048576;
/** Past the clean-up's grace period. */
const LATER = new Date(Date.now() + 11 * 60_000);

/** A fresh photo path in an event's folder. */
function pathIn(eventId: string): string {
  return photoFolder(eventId) + randomUUID();
}

async function filesIn(eventId: string): Promise<string[]> {
  const [files] = await storage
    .bucket()
    .getFiles({ prefix: photoFolder(eventId) });
  return files.map((file) => file.name);
}

/** A modular card whose cover and second venue hold the given photos. */
function card(cover: string, venue = "", version = 0): InvitationDoc {
  return {
    kind: "modular",
    palette: "p",
    fontPair: "f",
    pattern: null,
    corners: "c",
    envelope: true,
    sections: [],
    values: {
      cover: { photo: cover },
      location: { venues: [{ name: "x" }, { photo: venue }] },
    },
    version,
  };
}

test("P1 a WebP is saved under the event and its path returned", async () => {
  const { id } = await createEvent();
  const path = await writePhoto(
    TEST_HOST,
    id,
    { bytes: photoBytes("webp"), type: "image/webp" },
    MODULAR,
  );
  expect(isPhotoPath(path)).toBe(true);
  expect(path.startsWith(`events/${id}/`)).toBe(true);
  expect(await uploaded(path)).toBe(true);
  const [meta] = await storage.bucket().file(path).getMetadata();
  expect(meta.contentType).toBe("image/webp");
  expect(meta.cacheControl).toBe("public, max-age=86400");
});

test("P2 a JPEG is saved", async () => {
  const { id } = await createEvent();
  const path = await writePhoto(
    TEST_HOST,
    id,
    { bytes: photoBytes("jpeg"), type: "image/jpeg" },
    MODULAR,
  );
  const [meta] = await storage.bucket().file(path).getMetadata();
  expect(meta.contentType).toBe("image/jpeg");
});

test("P3 other types, and bytes that don't match, are refused", async () => {
  const { id } = await createEvent();
  const save = (bytes: Buffer, type: string) =>
    refusedWith(writePhoto(TEST_HOST, id, { bytes, type }, MODULAR));
  expect(await save(photoBytes("png"), "image/png")).toBe("invalid");
  expect(await save(photoBytes("jpeg"), "image/webp")).toBe("invalid");
  expect(await filesIn(id)).toEqual([]);
});

test("P4 at most 4 MB, inclusive", async () => {
  const { id } = await createEvent();
  const save = (size: number) =>
    refusedWith(
      writePhoto(
        TEST_HOST,
        id,
        { bytes: photoBytes("webp", size), type: "image/webp" },
        MODULAR,
      ),
    );
  expect(await save(4 * MB)).toBe("ok");
  expect(await save(4 * MB + 1)).toBe("invalid");
});

test("P5 another host's event and a missing one are not found", async () => {
  const other = await createEvent({ hostId: "someone-else" });
  const photo = { bytes: photoBytes("webp"), type: "image/webp" };
  expect(
    await refusedWith(writePhoto(TEST_HOST, other.id, photo, MODULAR)),
  ).toBe("notFound");
  expect(
    await refusedWith(writePhoto(TEST_HOST, "missing-event", photo, MODULAR)),
  ).toBe("notFound");
});

test("P6 an event that isn't modular is refused", async () => {
  const { id } = await createEvent();
  const photo = { bytes: photoBytes("webp"), type: "image/webp" };
  expect(
    await refusedWith(
      writePhoto(TEST_HOST, id, photo, () => Promise.resolve(false)),
    ),
  ).toBe("notAllowed");
});

test("P7 the folder holds at most 30 photos", async () => {
  const { id } = await createEvent();
  const other = await createEvent();
  const photo = { bytes: photoBytes("webp"), type: "image/webp" };
  await Promise.all(Array.from({ length: 30 }, () => upload(pathIn(other.id))));
  await Promise.all(Array.from({ length: 29 }, () => upload(pathIn(id))));
  expect(await refusedWith(writePhoto(TEST_HOST, id, photo, MODULAR))).toBe(
    "ok",
  );
  expect(await refusedWith(writePhoto(TEST_HOST, id, photo, MODULAR))).toBe(
    "photosFull",
  );
});

test("P8 a photo sent again under its name is stored once, the same path back", async () => {
  const { id } = await createEvent();
  const photo = { bytes: photoBytes("webp"), type: "image/webp" };
  const name = randomUUID();
  const first = await writePhoto(TEST_HOST, id, photo, MODULAR, name);
  const again = await writePhoto(TEST_HOST, id, photo, MODULAR, name);
  expect(first).toBe(photoFolder(id) + name);
  expect(again).toBe(first);
  expect(await filesIn(id)).toEqual([first]);
});

test("P9 a resend is answered even when the folder is full", async () => {
  const { id } = await createEvent();
  const photo = { bytes: photoBytes("webp"), type: "image/webp" };
  const name = randomUUID();
  await Promise.all(Array.from({ length: 29 }, () => upload(pathIn(id))));
  const first = await writePhoto(TEST_HOST, id, photo, MODULAR, name);
  expect(await writePhoto(TEST_HOST, id, photo, MODULAR, name)).toBe(first);
});

test("P10 a name that isn't an id is refused", async () => {
  const { id } = await createEvent();
  const photo = { bytes: photoBytes("webp"), type: "image/webp" };
  for (const name of ["../x", "a/b", "photo", ""]) {
    expect(
      await refusedWith(writePhoto(TEST_HOST, id, photo, MODULAR, name)),
    ).toBe("invalid");
  }
});

test("D1 unused photos are deleted, used ones and other events' kept", async () => {
  const { id } = await createEvent();
  const other = await createEvent();
  const [a, b, c, d] = [pathIn(id), pathIn(id), pathIn(id), pathIn(other.id)];
  await Promise.all([a, b, c, d].map(upload));
  await deleteUnusedPhotos(id, card(a, b), LATER);
  expect(await uploaded(a)).toBe(true);
  expect(await uploaded(b)).toBe(true);
  expect(await uploaded(c)).toBe(false);
  expect(await uploaded(d)).toBe(true);
});

test("D2 a file younger than the grace period stays, then goes", async () => {
  const { id } = await createEvent();
  const [a, c] = [pathIn(id), pathIn(id)];
  await Promise.all([a, c].map(upload));
  await deleteUnusedPhotos(id, card(a));
  expect(await uploaded(c)).toBe(true);
  await deleteUnusedPhotos(id, card(a), LATER);
  expect(await uploaded(c)).toBe(false);
});

test("D3 a file that isn't a photo is left alone", async () => {
  const { id } = await createEvent();
  const other = `${photoFolder(id)}print/x`;
  await upload(other);
  await deleteUnusedPhotos(id, card(pathIn(id)), LATER);
  expect(await uploaded(other)).toBe(true);
});

async function cardVersion(id: string): Promise<number | undefined> {
  return (await db.doc(paths.invitation(id)).get()).data()?.version;
}

/** The invitation card's version and the event card's invitationVersion. */
async function versionsOf(id: string) {
  const event = (await db.doc(paths.event(id)).get()).data();
  return [await cardVersion(id), event?.invitationVersion];
}

async function refusedAfterSaved(bad: (id: string) => string) {
  const { id } = await createEvent();
  await writeInvitation(TEST_HOST, id, async () => card(""));
  const result = await refusedWith(
    writeInvitation(TEST_HOST, id, async () => card(bad(id), "", 1)),
  );
  return { result, versions: await versionsOf(id) };
}

test("W1 a card with another event's photo is refused", async () => {
  const other = await createEvent();
  const { result, versions } = await refusedAfterSaved(() => pathIn(other.id));
  expect(result).toBe("invalid");
  expect(versions).toEqual([1, 1]);
});

test("W2 a card with an unsaved photo is refused", async () => {
  const { result, versions } = await refusedAfterSaved(
    () => "blob:http://localhost:3000/x",
  );
  expect(result).toBe("invalid");
  expect(versions).toEqual([1, 1]);
});

test("W3 saving a card clears the photos it doesn't use", async () => {
  const { id } = await createEvent();
  const [a, b] = [pathIn(id), pathIn(id)];
  await Promise.all([a, b].map(upload));
  await writeInvitation(TEST_HOST, id, async () => card(a), undefined, LATER);
  expect(await filesIn(id)).toEqual([a]);
});

test("loadPhoto returns the bytes and type of a saved photo", async () => {
  const { id: eventId } = await createEvent();
  const bytes = photoBytes("webp", 200);
  const path = await writePhoto(
    TEST_HOST,
    eventId,
    { bytes, type: "image/webp" },
    MODULAR,
  );
  const found = await loadPhoto(path);
  expect(found?.type).toBe("image/webp");
  expect(found?.bytes.equals(bytes)).toBe(true);
});

test("loadPhoto is null for a missing photo and for a path that climbs out", async () => {
  expect(await loadPhoto(pathIn("e1"))).toBeNull();
  expect(await loadPhoto("events/e1/../x")).toBeNull();
});

test("loadPhoto is null for a file stored as another type", async () => {
  const path = pathIn("e1");
  await storage
    .bucket()
    .file(path)
    .save(photoBytes("png", 100), { contentType: "image/png" });
  expect(await loadPhoto(path)).toBeNull();
});

test("a past event takes no photo, unless frozen", async () => {
  const photo = { bytes: photoBytes("webp"), type: "image/webp" };
  const past = await createEvent({ date: "2029-01-09" });
  expect(
    await refusedWith(
      writePhoto(TEST_HOST, past.id, photo, MODULAR, undefined, NOW),
    ),
  ).toBe("notAllowed");
  expect(await filesIn(past.id)).toEqual([]);
  const frozen = await createEvent({
    date: "2029-01-09",
    frozen: { message: "Sorry", at: Timestamp.fromDate(NOW) },
  });
  expect(
    await refusedWith(
      writePhoto(TEST_HOST, frozen.id, photo, MODULAR, undefined, NOW),
    ),
  ).toBe("ok");
});

test("D4 the kept card's photos stay too", async () => {
  const { id } = await createEvent();
  const [a, b, c] = [pathIn(id), pathIn(id), pathIn(id)];
  await Promise.all([a, b, c].map(upload));
  const website = keptSchema.shape.card.parse(card(b));
  await deleteUnusedPhotos(
    id,
    {
      kind: "simple",
      values: { photo: a },
      envelope: true,
      opening: "slide",
      version: 1,
      kept: { templateId: "olive-garden", card: website },
    },
    LATER,
  );
  expect(await uploaded(a)).toBe(true);
  expect(await uploaded(b)).toBe(true);
  expect(await uploaded(c)).toBe(false);
});
