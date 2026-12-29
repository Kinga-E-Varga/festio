import type { ReactNode } from "react";
import { ExportGuestData } from "@/components/dashboard/ExportGuestData";
import { noticeHref } from "@/components/dashboard/notices";
import { Link } from "@/i18n/navigation";
import type { AttentionNotice } from "@/types/dashboard";

/**
 * A notice's action: a link to its page, the export itself for a past event's
 * guest data, or a plain button while it has neither yet.
 */
export function NoticeAction({
  notice,
  className,
  children,
}: {
  notice: AttentionNotice;
  className: string;
  children: ReactNode;
}) {
  const href = noticeHref(notice);
  if (notice.key === "deleting")
    return (
      <ExportGuestData eventId={notice.eventId} className={className}>
        {children}
      </ExportGuestData>
    );

  return href ? (
    <Link href={href} className={className}>
      {children}
    </Link>
  ) : (
    <button type="button" className={className}>
      {children}
    </button>
  );
}
