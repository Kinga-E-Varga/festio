import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { BoxHead } from "@/components/dashboard/BoxHead";
import { DatesThatMatter } from "@/components/dashboard/DatesThatMatter";
import { EventPageHeader } from "@/components/dashboard/EventPageHeader";
import { StatusTag } from "@/components/dashboard/StatusTag";
import { DeleteEventBox } from "@/components/dashboard/overview/DeleteEventBox";
import { PackageBox } from "@/components/dashboard/overview/PackageBox";
import { RepliesBox } from "@/components/dashboard/overview/RepliesBox";
import {
  CONTENT_WIDTH,
  LINK_TEXT,
  PAGE_BOX,
  TWO_COLUMNS,
} from "@/components/dashboard/styles";
import type { HostLogin } from "@/db/reads/host";
import { Link } from "@/i18n/navigation";
import { formatDay, invitationLink } from "@/lib/event";
import type { DashboardEvent } from "@/types/dashboard";

interface ArchivedOverviewProps {
  event: DashboardEvent;
  login: HostLogin;
  /** The kept invitation drawn and shrunk, View and Print on its corner; null without one. */
  picture: ReactNode | null;
}

/**
 * A closed event's Overview, the keepsake: the Overview's two columns with
 * what still applies. Its name, when it was held (or that it was frozen),
 * its old address, closed to guests, and View invitation; the picture; the
 * package. Beside them, the replies (the deletion and the totals kept), Key
 * dates, and Delete event. No to-dos, sharing or upgrade.
 */
export function ArchivedOverview({
  event,
  login,
  picture,
}: ArchivedOverviewProps) {
  const t = useTranslations("Event");
  const tNav = useTranslations("Nav");
  const locale = useLocale();

  return (
    <>
      <EventPageHeader event={event} title={tNav("overview")} />
      <div className={`@container mt-8 ${CONTENT_WIDTH.page}`}>
        <div className={TWO_COLUMNS}>
          <div className="flex flex-col gap-4">
            <section className={PAGE_BOX}>
              <BoxHead
                title={event.title}
                aside={<StatusTag status="past" large />}
              />
              <p className="body-text leading-[1.4]">
                {t("heldOn", { date: formatDay(event.date, locale) })}
              </p>
              <div className="mt-4 border-t border-neutral-200 pt-3 meta-text leading-[1.5]">
                <p>
                  {t.rich("oldAddress", {
                    link: invitationLink(event),
                    gone: (chunks) => (
                      <s className="text-neutral-700 decoration-neutral-500">
                        {chunks}
                      </s>
                    ),
                  })}
                </p>
                <p className="muted-text">{t("closedToGuests")}</p>
                {event.invitationKept ? (
                  <Link
                    href={`/invitations/${event.id}`}
                    className={`mt-2 inline-block ${LINK_TEXT}`}
                  >
                    {t("viewInvitation")}
                  </Link>
                ) : null}
              </div>
            </section>
            {picture}
            <PackageBox event={event} />
          </div>

          <div className="flex flex-col gap-4">
            <RepliesBox event={event} latest={[]} />
            <section className={PAGE_BOX}>
              <BoxHead title={t("keyDates")} />
              <DatesThatMatter event={event} />
            </section>
            <DeleteEventBox eventId={event.id} login={login} />
          </div>
        </div>
      </div>
    </>
  );
}
