"use client";

import { useTranslations } from "next-intl";
import { InviteNotice } from "./InviteNotice";
import type { NoticeLook } from "./notice-look";

/**
 * A cancelled event's page: the cancel, and the host's own message to guests.
 * A client component so its words come from the invite layout's provider,
 * in the invitation's language: a guest link has no locale of its own.
 */
export function CancelledNotice({
  look,
  message,
}: {
  look: NoticeLook;
  message?: string;
}) {
  const t = useTranslations("Rsvp");
  return (
    <InviteNotice look={look}>
      <div className="flex flex-col gap-2">
        <h1 className={look.skin.title}>{t("cancelledTitle")}</h1>
        {message ? (
          <p className={`${look.skin.line} text-balance whitespace-pre-line`}>
            {message}
          </p>
        ) : null}
      </div>
    </InviteNotice>
  );
}
