import { after } from "next/server";
import { getLocale, getTranslations } from "next-intl/server";
import { ExportGuestData } from "@/components/dashboard/ExportGuestData";
import { EventPageHeader } from "@/components/dashboard/EventPageHeader";
import { BTN_LIST_OUTLINE } from "@/components/dashboard/guest-list/styles";
import { GuestManager } from "@/components/dashboard/guest-list/GuestManager";
import { ButtonIcon } from "@/components/icons";
import { eventPath, formatDay } from "@/lib/event";
import { lastDeletion } from "@/lib/event-history";
import { loadGuests } from "@/db/reads/guests";
import { eventMetadata, openEvent } from "@/db/reads/access";
import { requireActiveHostId } from "@/db/reads/session";
import { repairCounts } from "@/db/writes/counts";

type Props = PageProps<"/[locale]/dashboard/events/[id]/guests">;

export async function generateMetadata({ params }: Props) {
  return eventMetadata((await params).id, "guests");
}

export default async function GuestsPage({ params }: Props) {
  /* Guests' personal data: a revoked session goes to sign-in. Checked alongside the reads. */
  const [, event] = await Promise.all([
    requireActiveHostId(),
    openEvent((await params).id),
  ]);
  /* Read alongside the page's words; a deleted event has none left to read. */
  const [t, tNav, tEvent, tExport, locale, initial] = await Promise.all([
    getTranslations("GuestList"),
    getTranslations("Nav"),
    getTranslations("Event"),
    getTranslations("GuestExport"),
    getLocale(),
    event.dataDeleted ? null : loadGuests(event),
  ]);
  /* Safety net: after the page is sent, fix any counter that drifted. */
  if (initial) after(() => repairCounts(event.id, initial));
  const guests = eventPath(event.id, "guests");
  const deletion = lastDeletion(event.history);

  return (
    <div className="@container">
      <EventPageHeader
        event={event}
        title={tNav("guests")}
        tabs={{
          label: t("tabs"),
          items: [
            {
              key: "list",
              label: t("sectionList"),
              href: guests,
              view: null,
            },
            {
              key: "summary",
              label: t("sectionSummary"),
              href: `${guests}?view=summary`,
              view: "summary",
            },
          ],
        }}
        action={
          event.dataDeleted ? null : (
            /* Never greyed: names added here show without a reload, so the page can't tell it is no longer empty. */
            <ExportGuestData
              eventId={event.id}
              className={`shrink-0 ${BTN_LIST_OUTLINE}`}
            >
              <ButtonIcon name="download" />
              {tExport("button")}
            </ExportGuestData>
          )
        }
      />

      {initial === null ? (
        /* What is left to say once the guest data is gone: when, and by whom. */
        <div className="mt-6">
          <p className="rounded-ui border border-neutral-500 bg-neutral-300 px-[15px] py-[13px] meta-text">
            {deletion
              ? tEvent(`deletedBy.${deletion.by}`, {
                  date: formatDay(deletion.on, locale),
                })
              : null}
          </p>
        </div>
      ) : (
        <GuestManager event={event} initial={initial} />
      )}
    </div>
  );
}
