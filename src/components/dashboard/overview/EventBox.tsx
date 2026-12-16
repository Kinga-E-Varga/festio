import { useTranslations } from "next-intl";
import { BoxHead } from "@/components/dashboard/BoxHead";
import { EventWhen } from "@/components/dashboard/EventWhen";
import { StatusTag } from "@/components/dashboard/StatusTag";
import {
  eventPage,
  openHref,
  type EventPageLink,
} from "@/components/dashboard/event-nav/pages";
import { CARD_FRAME, ICON_BASE, PAGE_BOX } from "@/components/dashboard/styles";
import { Icon } from "@/components/icons";
import { Link } from "@/i18n/navigation";
import { eventStatus } from "@/lib/event";
import type { DashboardEvent, IconName } from "@/types/dashboard";

/** Edit and Print floating 12px in from the picture's top right corner, side by side. */
const CORNER = "absolute top-3 right-3 flex gap-1.5";
/** One of them: an icon on the boxes' own fill and edge. */
const CORNER_ICON = `${ICON_BASE} ${CARD_FRAME} text-neutral-800 hover:bg-neutral-200 hover:text-neutral-950`;
/** One that can't open now: greyed, its reason on hover. */
const CORNER_OFF = `${ICON_BASE} ${CARD_FRAME} cursor-not-allowed text-neutral-500`;

/** The event itself: its name and status, its day. */
export function EventBox({
  event,
  className = "",
}: {
  event: DashboardEvent;
  /** Joins it to the card's box under it, once the columns stack. */
  className?: string;
}) {
  return (
    <section className={`${PAGE_BOX} ${className}`}>
      <BoxHead
        title={event.title}
        aside={<StatusTag status={eventStatus(event)} large />}
      />
      <EventWhen event={event} />
    </section>
  );
}

/** One icon on the picture's corner: the page's link, or greyed with the nav's reason. */
function CornerLink({
  page,
  icon,
  label,
}: {
  page: EventPageLink | undefined;
  icon: IconName;
  label: string;
}) {
  const t = useTranslations();
  const href = openHref(page);
  const glyph = <Icon name={icon} className="size-[18px]" strokeWidth={1.75} />;
  if (!href) {
    const reason = page?.disabledKey ? t(page.disabledKey) : label;
    return (
      <span
        aria-disabled="true"
        aria-label={`${label}: ${reason}`}
        data-tip={reason}
        className={CORNER_OFF}
      >
        {glyph}
      </span>
    );
  }
  return (
    <Link
      href={href}
      aria-label={label}
      data-tip={label}
      className={CORNER_ICON}
    >
      {glyph}
    </Link>
  );
}

/**
 * Edit (View on a past or kept invitation) and Print on the Overview's invitation
 * picture, which places them on its corner. Print only for a card: a website
 * has no printable page.
 */
export function PreviewActions({
  event,
  printable,
  keepsake = false,
}: {
  event: DashboardEvent;
  printable: boolean;
  /** A past or closed event's invitation: view only. */
  keepsake?: boolean;
}) {
  const t = useTranslations("Event");

  return (
    <div className={CORNER}>
      {keepsake ? (
        <CornerLink
          page={{
            key: "invitation",
            icon: "eye",
            href: `/invitations/${event.id}`,
          }}
          icon="eye"
          label={t("viewInvitation")}
        />
      ) : (
        <CornerLink
          page={eventPage(event, "invitation")}
          icon="pencil"
          label={t("editInvitation")}
        />
      )}
      {printable ? (
        <CornerLink
          page={eventPage(event, "print")}
          icon="printer"
          label={t("printInvitation")}
        />
      ) : null}
    </div>
  );
}
