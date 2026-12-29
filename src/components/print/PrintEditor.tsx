"use client";

import { type ReactNode, useState } from "react";
import { savePrintSettings } from "@/actions/event";
import { printVars, templateFontVars } from "@/lib/invitation";
import type { QrCode } from "@/lib/qr";
import type { InvitationTemplate } from "@/types/invitation";
import type { PrintSettings } from "@/types/print";
import { PrintFrame } from "./PrintFrame";
import { PrintPanel } from "./PrintPanel";
import { PrintPreview } from "./PrintPreview";

interface PrintEditorProps {
  eventId: string;
  /** The settings last saved; without them, what the card starts as. */
  initial: PrintSettings;
  template: InvitationTemplate;
  /** The card's front: the template's `Card`, with the event's words. */
  front: ReactNode;
  /** The guest-facing address, printed on the card. */
  link: string;
  /** The code that opens the invitation. */
  qr: QrCode;
  /** Printed under the link on Protected invitations, in their language. */
  passwordLine?: string;
  /** Where Quit goes: the event's Overview. */
  backTo?: string;
  /** A kept invitation, its guest data deleted: export saves nothing (the event takes no saves). */
  keepsake?: boolean;
}

/**
 * The print page. It is laid out like the invitation editor and takes the
 * same frame and panel, but what fills the middle is a sheet of paper being turned
 * rather than the invitation itself, and the panel beside it settles the
 * paper rather than the copy.
 *
 * Save and Export keep the settings on the event; Export downloads its PDF (`PrintFrame`).
 */
export function PrintEditor({
  eventId,
  initial,
  template,
  front,
  link,
  qr,
  passwordLine,
  backTo,
  keepsake = false,
}: PrintEditorProps) {
  const [settings, setSettings] = useState(initial);

  function change<Key extends keyof PrintSettings>(
    key: Key,
    value: PrintSettings[Key],
  ) {
    setSettings((current) => ({ ...current, [key]: value }));
  }

  return (
    <PrintFrame
      eventId={eventId}
      backTo={backTo}
      keepsake={keepsake}
      settings={settings}
      save={() => savePrintSettings(eventId, settings)}
      style={{ ...templateFontVars(template), ...printVars(template) }}
      className={`${template.fonts.primary.className} ${template.fonts.secondary.className}`}
      panel={(open, onClose) => (
        <PrintPanel
          settings={settings}
          open={open}
          locked={keepsake}
          onChange={change}
          onClose={onClose}
        />
      )}
    >
      <PrintPreview
        settings={settings}
        template={template}
        front={front}
        link={link}
        qr={qr}
        passwordLine={passwordLine}
      />
    </PrintFrame>
  );
}
