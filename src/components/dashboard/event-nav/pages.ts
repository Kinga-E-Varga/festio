import { eventPath, invitationUrl } from "@/lib/event";
import type { IconName, PickerEvent } from "@/types/dashboard";

type EventPageKey =
  | "overview"
  | "details"
  | "invitation"
  | "guests"
  | "seating"
  | "print"
  | "guestView";

interface EventPageLink {
  key: EventPageKey;
  icon: IconName;
  /** Absent on a page that can't be opened: the seating chart, not built yet. */
  href?: string;
  /** Opens in a tab of its own: the guest page, a past event's invitation. */
  external?: boolean;
  /** Set when there is no `href`: the full message key of the reason. */
  disabledKey?: string;
}

/**
 * The pages the nav lists for the picked event, in its order. A past one
 * still opens its settings and invitation, view only (`isReadOnly`), but has
 * no seating chart to wait for; a closed one has only its Overview left.
 */
export function navPages(event: PickerEvent): EventPageLink[] {
  const overview: EventPageLink = {
    key: "overview",
    icon: "calendar",
    href: eventPath(event.id),
  };
  if (event.archived) return [overview];
  const past = event.status === "past";
  const seating: EventPageLink = {
    key: "seating",
    icon: "seating",
    disabledKey: event.seatingAvailable
      ? "Nav.comingSoon"
      : "Event.seatingPaidOnly",
  };

  return [
    overview,
    { key: "details", icon: "pencil", href: eventPath(event.id, "details") },
    { key: "guests", icon: "guests", href: eventPath(event.id, "guests") },
    ...(past ? [] : [seating]),
    {
      key: "invitation",
      icon: "layers",
      href: `/invitations/${event.id}`,
      /* Past, it is the invitation alone, with no way back. */
      external: past,
    },
    { key: "print", icon: "printer", href: `/prints/${event.id}` },
    {
      key: "guestView",
      icon: "eye",
      href: invitationUrl(event),
      external: true,
    },
  ];
}

/**
 * Where picking `next` goes from `pathname`: the same page for the new
 * event when it is one that can be kept; else its Overview.
 */
export function switchHref(pathname: string, next: PickerEvent): string {
  const sub = pathname.match(/^\/dashboard\/events\/[^/]+\/([^/]+)/)?.[1];
  return eventPath(
    next.id,
    sub === "details" || sub === "guests" ? sub : undefined,
  );
}
