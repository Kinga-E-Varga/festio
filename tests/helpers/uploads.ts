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
