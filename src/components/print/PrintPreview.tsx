"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { ScaledStage } from "@/components/invitation/ScaledStage";
import type { InvitationTemplate } from "@/types/invitation";
import type { PrintSettings } from "@/types/print";
import type { WayIn } from "./card-page";
import { SimpleFront } from "./SimpleFront";
import { Written } from "./Written";

interface PrintPreviewProps extends WayIn {
  settings: PrintSettings;
  template: InvitationTemplate;
  /** The template's `Card`, with the event's words. */
  front: ReactNode;
}

/**
 * The printable, turned. Nothing here is the scaled design the guest page
 * paints — a printable is a sheet of paper, so it is drawn at whatever size
 * its slot allows and shown the way it will be handled: turned over, or
 * opened out.
 *
 * Each shape is its own component and holds its own turned/shut state, so
 * switching shape mounts a fresh card and the new one is always shut. Nothing
 * has to reach across and reset it. Once the host has switched, each new card
 * turns over or opens by itself, to show what it does; the first one, on
 * arrival, stays still.
 */
export function PrintPreview(props: PrintPreviewProps) {
  const [firstShape] = useState(props.settings.shape);
  const [switched, setSwitched] = useState(false);
  if (!switched && props.settings.shape !== firstShape) setSwitched(true);

  return (
    <div className="sheet">
      {props.settings.shape === "flat" ? (
        <FlatCard {...props} demo={switched} />
      ) : (
        <FoldedCard {...props} demo={switched} />
      )}
    </div>
  );
}

/** A beat before the card turns by itself. */
const DEMO_DELAY = 300;

/**
 * A card's turned/shut state. With `demo` it turns once by itself as it
 * mounts and stays turned, unless the host asks for less motion; a click of
 * their own before then cancels it.
 */
function useTurn(demo: boolean) {
  const [open, setOpen] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!demo || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const id = window.setTimeout(() => setOpen(true), DEMO_DELAY);
    timer.current = id;
    return () => window.clearTimeout(id);
  }, [demo]);

  function toggle() {
    window.clearTimeout(timer.current);
    setOpen((was) => !was);
  }

  return { open, toggle };
}

interface CardProps extends PrintPreviewProps {
  demo: boolean;
}

/** One sheet, printed both sides and turned over. */
function FlatCard({ settings, demo, template, front, ...written }: CardProps) {
  const t = useTranslations("PrintPanel");
  const { open, toggle } = useTurn(demo);

  return (
    <TurnStage
      open={open}
      onToggle={toggle}
      ariaLabel={t("turnOver")}
      caption={open ? t("flipBack") : t("flip")}
    >
      <span className="sheet-view" data-pages={1}>
        <span className="flip" data-open={open}>
          <span className="leaf elevation-print">
            <Front template={template} front={front} />
          </span>
          <span
            className="leaf elevation-print"
            data-face="back"
            data-tint={settings.tinted}
          >
            <Written settings={settings} {...written} />
          </span>
        </span>
      </span>
    </TurnStage>
  );
}

/**
 * The same sheet folded in half, so it is two pages wide opened out and one
 * page wide shut. Only the right-hand page never moves; the cover and its
 * reverse are the two faces of the half that swings.
 */
function FoldedCard({
  settings,
  demo,
  template,
  front,
  ...written
}: CardProps) {
  const t = useTranslations("PrintPanel");
  const { open, toggle } = useTurn(demo);

  return (
    <TurnStage
      open={open}
      onToggle={toggle}
      ariaLabel={t("openCard")}
      caption={open ? t("clickClose") : t("clickOpen")}
    >
      <span className="sheet-view" data-pages={2}>
        <span className="fold" data-open={open}>
          {/* The half that stays put — what the cover swings away from. */}
          <span className="fold-page">
            <span className="leaf elevation-print" data-tint={settings.tinted}>
              <Written settings={settings} {...written} />
            </span>
          </span>

          <span className="fold-page fold-flap" data-open={open}>
            <span className="leaf elevation-print">
              <Front template={template} front={front} />
            </span>
            {/* The back of the cover — bare paper, or the template's colour. */}
            <span
              className="leaf elevation-print"
              data-face="back"
              data-tint={settings.tinted}
            />
          </span>
        </span>
      </span>
    </TurnStage>
  );
}

/**
 * The shared shell both shapes turn inside: one pressable button holding the
 * shape's own faces, and the caption underneath that names what a click does.
 * Only the faces and the wording differ between a flat card and a folded one.
 */
function TurnStage({
  open,
  onToggle,
  ariaLabel,
  caption,
  children,
}: {
  open: boolean;
  onToggle: () => void;
  ariaLabel: string;
  caption: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={open}
      aria-label={ariaLabel}
      onClick={onToggle}
      className="sheet-stack"
    >
      {children}
      <Caption>{caption}</Caption>
    </button>
  );
}

/**
 * What to do with the card, under the card. A `span` rather than a `p`: the
 * whole stage is one button now, and a button may only hold phrasing content.
 */
function Caption({ children }: { children: string }) {
  return (
    <span className="block eyebrow tracking-[0.16em]! text-[color:var(--c2)]">
      {children}
    </span>
  );
}

/** The invitation's own card, which is not edited here: as large as the face, never scrolling in it. */
function Front({
  template,
  front,
}: Pick<PrintPreviewProps, "template" | "front">) {
  const { width, height } = template.design;
  return (
    <SimpleFront
      template={template}
      className="flex size-full bg-(--print-edge) *:overflow-hidden!"
    >
      <ScaledStage width={width} height={height}>
        {front}
      </ScaledStage>
    </SimpleFront>
  );
}
