import { storage } from "@/db/admin";

/*
 * An event's uploads on the test Storage emulator, for the deletion tests.
 */

/** A small file at `path` in the default bucket. */
export async function upload(path: string): Promise<void> {
  await storage.bucket().file(path).save(Buffer.from("not a photo"));
}

/** Whether a file is still at `path`. */
export async function uploaded(path: string): Promise<boolean> {
  const [found] = await storage.bucket().file(path).exists();
  return found;
}

/** A fake photo: the right first bytes for its kind, zeros after, `size` bytes in all. */
export function photoBytes(kind: "webp" | "jpeg" | "png", size = 100): Buffer {
  const head =
    kind === "webp"
      ? Buffer.from("RIFF\0\0\0\0WEBP", "latin1")
      : kind === "jpeg"
        ? Buffer.from([0xff, 0xd8, 0xff])
        : Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([head, Buffer.alloc(size - head.length)]);
}
