import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { guestSheets } from "@/components/dashboard/guest-list/guest-sheets";
import { hostEvent } from "@/db/reads/access";
import { loadGuests } from "@/db/reads/guests";
import { loadActiveHostId } from "@/db/reads/session";
import { languageSchema, timeZoneSchema } from "@/db/schemas/common";
import type { SaveError } from "@/db/writes/save";
import { countHostSave } from "@/db/writes/rate-limit";
import { hasGuestData } from "@/lib/event";
import { toXlsx } from "@/lib/xlsx";

/** The language the host reads Festio in, and their browser's time zone: UTC when it can't tell. */
const bodySchema = z.object({
  locale: languageSchema,
  zone: timeZoneSchema.catch("UTC"),
});

function refuse(error: SaveError | "empty", status: number) {
  return Response.json({ error }, { status });
}

/**
 * Export guest data: the event's summary, replies and who hasn't replied, as
 * an Excel file for its host alone. Made on the spot and never kept; so many
 * an hour (`EXPORT_LIMIT_PER_HOUR`), as each one reads every reply.
 */
export async function POST(
  req: Request,
  { params }: RouteContext<"/api/guest-export/[id]">,
) {
  const host = await loadActiveHostId();
  if (!host) return refuse("notFound", 401);
  const body = bodySchema.safeParse(await req.json().catch(() => null));
  if (!body.success) return refuse("invalid", 400);
  const { id } = await params;
  const event = await hostEvent(id);
  if (!event || event.dataDeleted) return refuse("notFound", 404);

  try {
    /* Counted before every reply is read; an empty one reads next to nothing. */
    if (!hasGuestData(event)) return refuse("empty", 409);
    if ((await countHostSave(host, new Date(), "export")) !== "ok") {
      return refuse("tooMany", 429);
    }
    const { locale, zone } = body.data;
    const [guests, t, tSuggested, tExport] = await Promise.all([
      loadGuests(event),
      getTranslations({ locale, namespace: "GuestList" }),
      getTranslations({ locale, namespace: "Suggested" }),
      getTranslations({ locale, namespace: "GuestExport" }),
    ]);
    const file = await toXlsx(
      guestSheets({
        guests,
        useList: event.preloaded,
        expected: event.expectedGuests,
        t,
        tSuggested,
        tExport,
        locale,
        zone,
      }),
    );
    return new Response(new Uint8Array(file), {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${event.slug}-guests.xlsx"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    /* The error's name alone: its message could hold a guest's words. */
    console.error(
      "Guest export failed",
      id,
      error instanceof Error ? error.name : "unknown",
    );
    return refuse("failed", 500);
  }
}
