"use client";

import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { Toast, useToast } from "@/components/dashboard/Toast";

/** The address mark Create's last step sets: this page opens right after the event was made. */
export const CREATED_PARAM = "created";

/**
 * "Your event is ready." once, after Create sends the host to the new event;
 * the mark leaves the address at once, so a reload or Back doesn't say it again.
 */
export function EventCreatedToast() {
  const t = useTranslations("EventPage");
  const toast = useToast();
  const { show } = toast;

  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has(CREATED_PARAM)) return;
    url.searchParams.delete(CREATED_PARAM);
    window.history.replaceState(null, "", url);
    show(t("created"), "neutral");
  }, [show, t]);

  return <Toast message={toast.message} tone={toast.tone} />;
}
