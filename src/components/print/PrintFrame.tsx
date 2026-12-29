"use client";

import { useTranslations } from "next-intl";
import { type CSSProperties, type ReactNode, useState } from "react";
import type { SaveError } from "@/db/writes/save";
import { orFailed } from "@/lib/action";
import { useLeaveWarning } from "@/lib/leave-warning";
import { useToast } from "@/components/dashboard/Toast";
import { EditorFrame } from "@/components/invitation/EditorFrame";
import { downloadPdf } from "./download-pdf";
import { useEditing } from "@/components/invitation/useEditing";
import type { ActionResult } from "@/types/actions";

/**
 * The print page's own palette. A printable is Festio's artifact, not the
 * invitation's — the template's colours stop at the card's artwork, and the
 * page around it is painted from here. The strip and the form are the
 * editors' own, in the app's palette.
 *
 * Same var names as a template's palette, so the leaf faces read this
 * without knowing they are on the print page. `--print-ground` is the page
 * behind the paper.
 */
const PRINT_PALETTE = {
  "--c1": "#2F281F",
  "--c2": "#8D7D6A",
  "--c3": "#F8F2E0",
  "--c4": "#8D7D6A",
  "--c5": "#C6B379",
  "--c6": "#7B2C30",
  "--print-ground": "var(--color-neutral-50)",
} as CSSProperties;

/** What the host is told when no PDF came. */
const EXPORT_ERRORS = {
  tooMany: "exportTooMany",
  failed: "exportFailed",
} as const;

/**
 * A print page, simple or Signature: the invitation editor's frame, the
 * paper in the middle and its settings beside it. Save keeps the settings
 * on the event, finished or not; Export too, once nothing is lacking, then
 * downloads the card's PDF, made on the server from what was saved.
 */
export function PrintFrame({
  eventId,
  backTo,
  keepsake,
  refuse,
  settings,
  save,
  style,
  className = "",
  panel,
  children,
}: {
  eventId: string;
  /** Where Quit goes: the event's Overview. */
  backTo?: string;
  /** The event takes no saves (past, or kept): export saves nothing. */
  keepsake: boolean;
  /** Asked on Export: what the paper still lacks, said to the host instead of exporting. */
  refuse?: () => string | undefined;
  /** What `save` keeps, as the host has it now: Save is on, and leaving asks, while it isn't what was last saved. */
  settings: unknown;
  save: () => Promise<ActionResult<undefined, SaveError>>;
  /** The invitation's fonts and colours, for what is on the paper. */
  style?: CSSProperties;
  className?: string;
  panel: (open: boolean, onClose: () => void) => ReactNode;
  /** The paper. */
  children: ReactNode;
}) {
  /*
   * Answered at every width. Below the breakpoint the form covers the
   * paper; above it the form sits beside the paper and closing it hands the
   * width over — see `.sheet-form`. Open on arrival only beside the paper
   * (`useEditing`).
   */
  const [editing, setEditing] = useEditing();
  const t = useTranslations("HostEditor");
  const tError = useTranslations("SaveErrors");
  const toast = useToast();

  const current = JSON.stringify(settings);
  const [saved, setSaved] = useState(current);
  const [sending, setSending] = useState(false);
  const [exporting, setExporting] = useState(false);
  const dirty = !keepsake && current !== saved;
  useLeaveWarning(dirty, t("leaveUnsaved"));

  /** Keeps the settings as they are, finished or not; whether it did. */
  async function keep(): Promise<boolean> {
    setSending(true);
    const result = await orFailed(save());
    setSending(false);
    if (result.success) setSaved(current);
    else toast.show(tError(result.error), "error");
    return result.success;
  }

  async function savePrint() {
    if (await keep()) toast.show(t("printSaved"));
  }

  async function exportPrint() {
    if (sending || exporting) return;
    const lacking = keepsake ? undefined : refuse?.();
    if (lacking) {
      toast.show(lacking, "error");
      setEditing(true);
      return;
    }
    setExporting(true);
    toast.show(t("exportingLong"), "neutral");
    if (keepsake || (await keep())) {
      const result = await downloadPdf(eventId);
      if (result === "done") toast.show(t("exported"));
      else toast.show(t(EXPORT_ERRORS[result]), "error");
    }
    setExporting(false);
  }

  return (
    <EditorFrame
      backTo={backTo}
      views={[{ id: "edit", label: t("edit"), icon: "brush" }]}
      view="edit"
      open={editing}
      onView={() => setEditing(true)}
      onClose={() => setEditing(false)}
      action={{
        kind: "export",
        busy: exporting,
        onExport: exportPrint,
        save: keepsake
          ? undefined
          : { dirty: dirty && !sending && !exporting, onSave: savePrint },
      }}
      toast={toast}
    >
      <div
        style={{ ...style, ...PRINT_PALETTE }}
        className={`invite relative flex h-full flex-col overflow-hidden bg-[var(--print-ground)] invite:flex-row ${className}`}
      >
        {/*
         * The paper sizes itself against what is left beside the panel or
         * the strip — never partly behind either.
         */}
        <div className="relative flex min-h-0 min-w-0 flex-1">{children}</div>
        {panel(editing, () => setEditing(false))}
      </div>
    </EditorFrame>
  );
}
