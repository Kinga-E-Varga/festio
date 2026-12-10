import { loadPhoto } from "@/db/reads/photos";
import { PHOTO_CACHE_SECONDS } from "@/lib/config";

/** A stored photo, for guests and the editor; `next/image` optimizes from it. */
export async function GET(
  _req: Request,
  ctx: RouteContext<"/api/photos/[event]/[photo]">,
) {
  const { event, photo } = await ctx.params;
  const found = await loadPhoto(`events/${event}/${photo}`);
  if (!found) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(found.bytes), {
    headers: {
      "Content-Type": found.type,
      "Cache-Control": `public, max-age=${PHOTO_CACHE_SECONDS}`,
      "X-Robots-Tag": "noindex",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
