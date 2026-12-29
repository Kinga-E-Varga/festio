"use client";

import { useLocale, useTranslations } from "next-intl";
import { type MouseEvent, type ReactNode, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { browserZone } from "@/components/create/zone";
import { LINK_TEXT } from "@/components/dashboard/styles";
import { Toast, useToast } from "@/components/dashboard/Toast";
import { downloadFile } from "@/lib/download";
import { hasGuestData } from "@/lib/event";
import type { DashboardEvent } from "@/types/dashboard";

/**
 * Export guest data: the event's replies, their summary and who hasn't
 * replied, as one Excel file. It says how it went in a toast of its own,
 * drawn outside its box so nothing clips it, yet inside a dialog it sits in.
 */
export function ExportGuestData({
  eventId,
  empty = false,
  className,
  children,
}: {
  eventId: string;
  /** Nothing to export: greyed, saying so. */
  empty?: boolean;
  className: string;
  /** The button's words, if not its own name. */
  children?: ReactNode;
}) {
  const t = useTranslations("GuestExport");
  const locale = useLocale();
  const toast = useToast();
  /* Set at once, unlike state: a second press in the same moment does nothing. */
  const working = useRef(false);
  const [busy, setBusy] = useState(false);
  const [toastIn, setToastIn] = useState<Element | null>(null);

  async function exportData(event: MouseEvent<HTMLButtonElement>) {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    setToastIn(event.currentTarget.closest("dialog") ?? document.body);
    toast.show(t("making"), "neutral");
    const result = await downloadFile(`/api/guest-export/${eventId}`, {
      locale,
      zone: browserZone(),
    });
    toast.show(t(result), result === "done" ? "success" : "error");
    working.current = false;
    setBusy(false);
  }

  return (
    <>
      <button
        type="button"
        onClick={exportData}
        disabled={empty}
        aria-busy={busy}
        title={empty ? t("empty") : undefined}
        className={className}
      >
        {children ?? t("button")}
      </button>
      {toastIn
        ? createPortal(
            <Toast message={toast.message} tone={toast.tone} />,
            toastIn,
          )
        : null}
    </>
  );
}

/** The same as a text link, greyed while the event has no guest data. */
export function ExportGuestLink({
  event,
  className = "",
}: {
  event: DashboardEvent;
  className?: string;
}) {
  return (
    <ExportGuestData
      eventId={event.id}
      empty={!hasGuestData(event)}
      className={`${className} ${LINK_TEXT} disabled:cursor-not-allowed disabled:text-neutral-500 disabled:no-underline`}
    />
  );
}
