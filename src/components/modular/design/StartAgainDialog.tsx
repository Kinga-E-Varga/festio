"use client";

import { useTranslations } from "next-intl";
import { Dialog, DialogActions } from "@/components/dashboard/Dialog";
import { BTN_WARN, BTN_WARN_OUTLINE } from "@/components/dashboard/styles";

/** Asked before a picked template replaces a look the host changed. Esc or a click outside keeps it. */
export function StartAgainDialog({
  name,
  onKeep,
  onStart,
}: {
  /** The picked template's. */
  name: string;
  onKeep: () => void;
  onStart: () => void;
}) {
  const t = useTranslations("DesignTab");
  return (
    <Dialog title={t("startAgainTitle", { name })} onDismiss={onKeep} warn>
      <p className="row-face">{t("startAgainBody")}</p>
      <DialogActions>
        <button type="button" onClick={onKeep} className={BTN_WARN_OUTLINE}>
          {t("startAgainKeep")}
        </button>
        <button type="button" onClick={onStart} className={BTN_WARN}>
          {t("startAgain")}
        </button>
      </DialogActions>
    </Dialog>
  );
}
