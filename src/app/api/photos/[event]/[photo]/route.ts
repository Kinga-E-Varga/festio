import { photoAudience } from "@/db/reads/photo-audience";
import { loadPhoto } from "@/db/reads/photos";
import { PHOTO_CACHE_SECONDS } from "@/lib/config";
import { isPhotoPath } from "@/lib/photos";

/**
 * A stored photo, for guests and the editor; `next/image` optimizes from it.
 * A closed event's are its host's alone: the keepsake draws them straight,
 * with the host's cookie, which `next/image` doesn't send.
 */
export async function GET(
  _req: Request,
  ctx: RouteContext<"/api/photos/[event]/[photo]">,
) {
  const { event, photo } = await ctx.params;
  const path = `events/${event}/${photo}`;
  /* The path first: only a photo's names a readable event card. */
  const audience = isPhotoPath(path) ? await photoAudience(event) : null;
  const found = audience && (await loadPhoto(path));
  if (!found) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(found.bytes), {
    headers: {
      "Content-Type": found.type,
      "Cache-Control": `${audience}, max-age=${PHOTO_CACHE_SECONDS}`,
      "X-Robots-Tag": "noindex",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
