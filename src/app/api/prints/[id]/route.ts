import { hostEvent } from "@/db/reads/access";
import { loadActiveHostId } from "@/db/reads/session";
import { paperPass } from "@/db/secret";
import type { SaveError } from "@/db/writes/save";
import { countHostSave } from "@/db/writes/rate-limit";
import { isGone } from "@/lib/event";
import { makePdf } from "@/lib/printer";

function refuse(error: SaveError, status: number) {
  return Response.json({ error }, { status });
}

/**
 * Export: the event's card, as last saved, as a print shop's PDF. For its
 * host alone, so many an hour (`EXPORT_LIMIT_PER_HOUR`): each one runs a
 * browser.
 */
export async function POST(
  _req: Request,
  { params }: RouteContext<"/api/prints/[id]">,
) {
  const host = await loadActiveHostId();
  if (!host) return refuse("notFound", 401);
  const { id } = await params;
  const event = await hostEvent(id);
  if (!event?.templateId || isGone(event)) return refuse("notFound", 404);

  const now = new Date();
  if ((await countHostSave(host, now, "export")) !== "ok") {
    return refuse("tooMany", 429);
  }
  const pdf = await makePdf(`/paper/${id}?pass=${paperPass(id, now)}`);
  if (!pdf) return refuse("failed", 502);
  return new Response(pdf, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${event.slug}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
