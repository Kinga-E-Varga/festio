"use client";

import type { CSSProperties, ReactNode } from "react";
import type { WayIn } from "@/components/print/card-page";
import { SimpleFront } from "@/components/print/SimpleFront";
import { Written } from "@/components/print/Written";
import { printVars, templateFontVars } from "@/lib/invitation";
import { CARD_MM } from "@/lib/paper-size";
import type { InvitationTemplate } from "@/types/invitation";
import type { PrintSettings } from "@/types/print";
import { Paper, PaperSheet } from "./PaperSheet";
import { usePaperReady } from "./usePaperReady";

/** CSS's own millimetre. */
const PX_PER_MM = 96 / 25.4;

/**
 * A simple card as it is printed. Flat: its front, then its back. Folded: the
 * sheet's outside, the front on the right half of it, then its inside, the
 * host's lines on the right half. The other halves are the paper alone.
 */
export function SimplePaper({
  template,
  settings,
  front,
  way,
}: {
  template: InvitationTemplate;
  settings: PrintSettings;
  /** The template's `Card`, with the event's words. */
  front: ReactNode;
  way: WayIn;
}) {
  usePaperReady("simple");
  const folded = settings.shape === "folded";
  const { width, height } = template.design;
  const design = {
    "--design-w": `${width}px`,
    "--design-h": `${height}px`,
    "--scale":
      PX_PER_MM * Math.min(CARD_MM.width / width, CARD_MM.height / height),
  } as CSSProperties;
  const written = (
    <div className="paper-face">
      <Written settings={settings} {...way} />
    </div>
  );

  return (
    <Paper
      kind={settings.shape}
      style={{ ...templateFontVars(template), ...printVars(template) }}
      className={`${template.fonts.primary.className} ${template.fonts.secondary.className}`}
    >
      <PaperSheet>
        <div className="paper-ground" data-tint={settings.tinted}>
          <div className="paper-side paper-edge" data-half={folded}>
            <div className="paper-face" style={design}>
              <SimpleFront template={template} className="paper-front">
                {front}
              </SimpleFront>
            </div>
          </div>
        </div>
      </PaperSheet>
      <PaperSheet>
        <div className="paper-ground" data-tint={settings.tinted}>
          <div className="paper-side" data-half={folded}>
            {written}
          </div>
        </div>
      </PaperSheet>
    </Paper>
  );
}
