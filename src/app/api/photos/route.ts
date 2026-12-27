import { loadActiveHostId } from "@/db/reads/session";
import { writePhoto } from "@/db/writes/photos";
import { SaveRefused, type SaveError } from "@/db/writes/save";
import { PHOTO_MAX_MB } from "@/lib/config";
import { MB } from "@/lib/photos";
import { packageCovers } from "@/lib/packages";

const STATUS: Partial<Record<SaveError, number>> = {
  invalid: 400,
  notFound: 404,
  notAllowed: 403,
  photosFull: 409,
};

/** What a multipart body adds around the photo itself. */
const FORM_EXTRA_BYTES = 64 * 1024;

function refuse(error: SaveError, status: number) {
  return Response.json({ error }, { status });
}

/** The host's upload at Save: one photo into the event's folder, its path back. */
export async function POST(req: Request) {
  const host = await loadActiveHostId();
  if (!host) return refuse("notFound", 401);
  const length = Number(req.headers.get("content-length"));
  if (!length || length > PHOTO_MAX_MB * MB + FORM_EXTRA_BYTES) {
    return refuse("invalid", 413);
  }
  try {
    const data = await req.formData();
    const event = data.get("event");
    const photo = data.get("photo");
    /* A draft photo's own key: a retry gets the stored one back (`writePhoto`). */
    const name = data.get("name") ?? undefined;
    if (
      typeof event !== "string" ||
      !event ||
      event.includes("/") ||
      !(photo instanceof File) ||
      (name !== undefined && typeof name !== "string")
    ) {
      return refuse("invalid", 400);
    }
    const path = await writePhoto(
      host,
      event,
      { bytes: Buffer.from(await photo.arrayBuffer()), type: photo.type },
      /* The package, not the saved template: photos go up before the save that moves a simple invitation to a modular one. */
      (e) => packageCovers(e.package, "signature"),
      name,
    );
    return Response.json({ path });
  } catch (error) {
    if (error instanceof SaveRefused) {
      return refuse(error.reason, STATUS[error.reason] ?? 500);
    }
    console.error("Photo upload failed", error);
    return refuse("failed", 500);
  }
}
