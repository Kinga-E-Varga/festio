"use client";

import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { Toast, useToast } from "@/components/dashboard/Toast";
import { ACCOUNT_EXITS } from "@/lib/account-exit";

/**
 * "Your account was deleted." once, after Settings or a sign-in sends the host here; the
 * mark leaves the address at once, so a reload or Back doesn't say it again.
 */
export function AccountDeletedToast() {
  const t = useTranslations("Settings");
  const toast = useToast();
  const { show } = toast;

  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has(ACCOUNT_EXITS.deleted.mark)) return;
    url.searchParams.delete(ACCOUNT_EXITS.deleted.mark);
    window.history.replaceState(null, "", url);
    show(t("deleted"), "neutral");
  }, [show, t]);

  return <Toast message={toast.message} tone={toast.tone} />;
}
