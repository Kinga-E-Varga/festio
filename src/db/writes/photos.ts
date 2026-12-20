import { randomUUID } from "node:crypto";
import { storage } from "@/db/admin";
import type { EventDoc } from "@/db/schemas/event";
import type { InvitationDoc } from "@/db/schemas/invitation";
import { readOwnEvent, refusePast } from "@/db/writes/event";
import { SaveRefused } from "@/db/writes/save";
import {
  PHOTO_CACHE_SECONDS,
  PHOTO_DELETE_GRACE_MINUTES,
  PHOTO_FOLDER_MAX,
  PHOTO_MAX_MB,
} from "@/lib/config";
import { isUuid } from "@/lib/id";
import { isPhotoPath, MB, photoFolder, photoPathsOf } from "@/lib/photos";

/*
 * A host's photos in Storage: storing one with every check, and clearing the
 * ones an invitation no longer uses.
 */

/** WebP (`RIFF????WEBP`) or JPEG (`FF D8 FF`), by its type and its first bytes. */
function isPhoto(bytes: Buffer, type: string): boolean {
  if (type === "image/webp") {
    return (
      bytes.length >= 12 &&
      bytes.toString("latin1", 0, 4) === "RIFF" &&
      bytes.toString("latin1", 8, 12) === "WEBP"
    );
  }
  if (type === "image/jpeg") {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  return false;
}

/**
 * Stores one photo under the event and returns its path. The type and size
 * are checked first, then that the event is the host's and not past (unless
 * frozen), that `modular` says
 * it takes photos, and that its folder isn't full. `name` (a UUID: a draft
 * photo's own key) makes a resend harmless: a retry whose first answer was
 * lost gets the photo already stored back, not a second copy.
 */
export async function writePhoto(
  hostId: string,
  eventId: string,
  photo: { bytes: Buffer; type: string },
  modular: (event: EventDoc) => Promise<boolean>,
  name?: string,
  now: Date = new Date(),
): Promise<string> {
  if (
    !isPhoto(photo.bytes, photo.type) ||
    photo.bytes.length > PHOTO_MAX_MB * MB ||
    (name !== undefined && !isUuid(name))
  ) {
    throw new SaveRefused("invalid");
  }
  const event = await readOwnEvent(hostId, eventId);
  refusePast(event, now);
  if (!(await modular(event))) throw new SaveRefused("notAllowed");
  const bucket = storage.bucket();
  const path = photoFolder(eventId) + (name ?? randomUUID());
  if (name !== undefined && (await bucket.file(path).exists())[0]) return path;
  const [files] = await bucket.getFiles({
    prefix: photoFolder(eventId),
    maxResults: PHOTO_FOLDER_MAX,
  });
  if (files.length >= PHOTO_FOLDER_MAX) throw new SaveRefused("photosFull");
  await bucket.file(path).save(photo.bytes, {
    contentType: photo.type,
    metadata: { cacheControl: `public, max-age=${PHOTO_CACHE_SECONDS}` },
  });
  return path;
}

/**
 * Deletes the photos in the event's folder that the saved card doesn't point
 * at, nor the other type it keeps. Files younger than the grace period stay (another editor may be about
 * to save them; none once the event takes no saves), and so does anything
 * that isn't a photo's path.
 */
export async function deleteUnusedPhotos(
  eventId: string,
  card: InvitationDoc,
  now: Date = new Date(),
  graceMinutes: number = PHOTO_DELETE_GRACE_MINUTES,
): Promise<void> {
  const used = new Set([
    ...photoPathsOf(card.values),
    ...photoPathsOf(card.kept?.card.values),
  ]);
  const oldest = now.getTime() - graceMinutes * 60_000;
  const [files] = await storage
    .bucket()
    .getFiles({ prefix: photoFolder(eventId) });
  await Promise.all(
    files
      .filter(
        (file) =>
          isPhotoPath(file.name) &&
          !used.has(file.name) &&
          new Date(String(file.metadata.timeCreated)).getTime() <= oldest,
      )
      .map((file) => file.delete()),
  );
}
