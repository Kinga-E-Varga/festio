"use client";

import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { PREVIEW_EDGE } from "@/components/dashboard/styles";
import { ScaledStage } from "@/components/invitation/ScaledStage";
import { ModularInvitation } from "@/components/modular/ModularInvitation";
import { inviteTheme } from "@/lib/invitation";
import type { Language } from "@/lib/language";
import { resolveDesign } from "@/modular/state";
import type { InvitationTemplate } from "@/types/invitation";
import type {
  InvitationBasics,
  ModularLibrary,
  ModularState,
} from "@/types/modular";

/**
 * The picture's frame, nothing inside it reachable but the Edit tag on its
 * corner. `inert` takes clicks, focus and screen readers off the copy; the
 * image role around it is the one picture they read, the tag beside it, as
 * an image's insides are hidden. `isolate` keeps the copy's own layers (a
 * sticky header) under the tag.
 */
const FRAME = "relative isolate w-full overflow-clip";

/** The width both pictures are laid out at, then shrunk to their box. */
const PAGE_WIDTH = 700;
/** Its shape, height over width: about a simple card's (1080 × 1532). */
const CARD_SHAPE = 7 / 5;
/** Its height at most once the Overview's columns stack and it spans the page: a stacked simple card's. */
const STACKED_HEIGHT = 520;

/** The page, laid out at `PAGE_WIDTH` and the box's height, shrunk to the box. */
const PAGE = "h-(--page-h) w-(--page-w) origin-top-left scale-(--fit-scale)";

/**
 * Both pictures' box: the column's width, shaped like a simple card
 * (`CARD_SHAPE`), or once the columns stack (`--stacked`, set by the frame's
 * container query) the page's width and no taller than `STACKED_HEIGHT`.
 * Measured, and measured again as it changes; `vars` carry the page's size
 * and scale, `box` its classes. `redo` is what else changes the picture.
 */
function usePreviewFit(redo: unknown) {
  const frame = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<{ scale: number; height: number } | null>(
    null,
  );

  useLayoutEffect(() => {
    const box = frame.current;
    if (!box) return;
    const measure = () => {
      const width = box.clientWidth;
      const stacked =
        getComputedStyle(box).getPropertyValue("--stacked").trim() === "1";
      const shaped = width * CARD_SHAPE;
      setFit({
        scale: width / PAGE_WIDTH,
        height: stacked ? Math.min(shaped, STACKED_HEIGHT) : shaped,
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, [redo]);

  const vars = {
    "--page-w": `${PAGE_WIDTH}px`,
    "--page-h": `${fit ? fit.height / fit.scale : 0}px`,
    "--fit-scale": fit?.scale ?? 1,
    "--fit-h": `${fit?.height ?? 0}px`,
  } as CSSProperties;

  /* Hidden until measured, so it never shows at full size. */
  const box = `${FRAME} h-(--fit-h) rounded-ui border ${PREVIEW_EDGE} [--stacked:0] @max-[860px]:[--stacked:1] ${fit ? "" : "invisible"}`;

  return { frame, fit, vars, box };
}

/**
 * A simple invitation's page as a guest sees it on a 700px screen, without
 * the reply panel: the page's ground, the card fitted on it with its shadow.
 * Drawn live, so nothing is saved or goes stale. In the modular picture's
 * box (`usePreviewFit`).
 */
export function SimplePreview({
  template,
  label,
  corner,
  children,
}: {
  template: InvitationTemplate;
  /** What the picture is, for screen readers. */
  label: string;
  /** The Edit tag on its corner. */
  corner: ReactNode;
  /** The card, drawn on the server with the event's values. */
  children: ReactNode;
}) {
  const { width, height, minScale, maxScale, shadow } = template.design;
  const theme = inviteTheme(template);
  const { frame, vars, box } = usePreviewFit(template);

  return (
    <div ref={frame} style={vars} className={box}>
      <div role="img" aria-label={label}>
        <div inert style={theme.style} className={`${theme.className} ${PAGE}`}>
          {/* The guest page's padding, outside the stage, as there. */}
          <div className="flex size-full p-1">
            <ScaledStage
              width={width}
              height={height}
              minScale={minScale}
              maxScale={maxScale}
              shadow={shadow}
            >
              {children}
            </ScaledStage>
          </div>
        </div>
      </div>
      {corner}
    </div>
  );
}

/** The sections the modular picture keeps: the cover alone. */
const PREVIEW_SECTIONS = new Set(["cover"]);

/**
 * A modular invitation's cover, nothing else, laid out 700px wide
 * (`PAGE_WIDTH`) and shrunk to its box (`usePreviewFit`): a picture, not for
 * reading. The cover fills the box, its photo cropped. No envelope: the page
 * itself shows.
 */
export function ModularPreview({
  library,
  state,
  basics,
  language,
  label,
  corner,
}: {
  library: ModularLibrary;
  state: ModularState;
  basics: InvitationBasics;
  language: Language;
  label: string;
  /** The Edit tag on its corner. */
  corner: ReactNode;
}) {
  const design = useMemo(() => {
    const full = resolveDesign({ ...state, envelope: false }, library);
    return (
      full && {
        ...full,
        sections: full.sections.filter(({ definition }) =>
          PREVIEW_SECTIONS.has(definition.id),
        ),
      }
    );
  }, [state, library]);
  const { frame, fit, vars, box } = usePreviewFit(design);
  if (!design) return null;

  return (
    <div ref={frame} style={vars} className={box}>
      <div role="img" aria-label={label}>
        <div inert className="w-(--page-w) origin-top-left scale-(--fit-scale)">
          <ModularInvitation
            design={design}
            basics={basics}
            language={language}
            hero={fit ? `${fit.height / fit.scale}px` : undefined}
          />
        </div>
      </div>
      {corner}
    </div>
  );
}
