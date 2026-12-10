import { storage } from "@/db/admin";
import { isPhotoPath } from "@/lib/photos";

/** What a stored photo can be: the types `writePhoto` takes. */
const SERVED_TYPES = ["image/webp", "image/jpeg"];

/** A stored photo's bytes and type, or null: not a photo's path, no such file, or not a WebP or JPEG. */
export async function loadPhoto(
  path: string,
): Promise<{ bytes: Buffer; type: string } | null> {
  if (!isPhotoPath(path)) return null;
  const file = storage.bucket().file(path);
  try {
    const [[bytes], [metadata]] = await Promise.all([
      file.download(),
      file.getMetadata(),
    ]);
    const type = metadata.contentType ?? "";
    return SERVED_TYPES.includes(type) ? { bytes, type } : null;
  } catch (error) {
    if ((error as { code?: number }).code === 404) return null;
    throw error;
  }
}
