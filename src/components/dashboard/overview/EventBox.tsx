import { useTranslations } from "next-intl";
import { BoxHead } from "@/components/dashboard/BoxHead";
import { EventWhen } from "@/components/dashboard/EventWhen";
import { StatusTag } from "@/components/dashboard/StatusTag";
import { CARD_FRAME, ICON_BASE, PAGE_BOX } from "@/components/dashboard/styles";
import { Icon } from "@/components/icons";
import { Link } from "@/i18n/navigation";
import { eventStatus, isReadOnly } from "@/lib/event";
import type { DashboardEvent, IconName } from "@/types/dashboard";

/** Edit and Print floating 12px in from the picture's top right corner, side by side. */
const CORNER = "absolute top-3 right-3 flex gap-1.5";
/** One of them: an icon on the boxes' own fill and edge. */
const CORNER_ICON = `${ICON_BASE} ${CARD_FRAME} text-neutral-800 hover:bg-neutral-200 hover:text-neutral-950`;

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

/** One icon on the picture's corner. */
function CornerLink({
  href,
  icon,
  label,
  newTab = false,
}: {
  href: string;
  icon: IconName;
  label: string;
  newTab?: boolean;
}) {
  return (
    <Link
      href={href}
      {...(newTab && { target: "_blank", rel: "noreferrer" })}
      aria-label={label}
      data-tip={label}
      className={CORNER_ICON}
    >
      <Icon name={icon} className="size-[18px]" strokeWidth={1.75} />
    </Link>
  );
}

/**
 * Edit (View, in a tab of its own, on a past or closed event) and Print on
 * the Overview's invitation picture, which places them on its corner.
 */
export function PreviewActions({ event }: { event: DashboardEvent }) {
  const t = useTranslations("Event");
  const viewOnly = isReadOnly(event);

  return (
    <div className={CORNER}>
      <CornerLink
        href={`/invitations/${event.id}`}
        icon={viewOnly ? "eye" : "pencil"}
        label={t(viewOnly ? "viewInvitation" : "editInvitation")}
        newTab={viewOnly}
      />
      <CornerLink
        href={`/prints/${event.id}`}
        icon="printer"
        label={t("printInvitation")}
      />
    </div>
  );
}
