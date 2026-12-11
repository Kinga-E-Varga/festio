"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import type { CardShadow } from "@/types/invitation";
import { INVITE_SCROLL } from "./styles";

/**
 * Measurement has to land before paint or the card flashes at the wrong size.
 * `useLayoutEffect` does that on the client and warns on the server, where
 * there is nothing to measure — so the server takes the effect that does
 * nothing instead of the one that complains about it.
 */
const useMeasureEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Below this the card is unreadable, so the stage scrolls instead. */
const MIN_SCALE = 0.18;
const MAX_SCALE = 1;

/**
 * The room left around a card with a shadow, in design px — so it shrinks
 * with the card, and a small card looks like the big one. Deep enough for the
 * deepest shadow in `globals.css`.
 */
const SHADOW_SPACE = 28;

/**
 * The scale a card of `width` × `height` takes in a slot of `slotWidth` ×
 * `slotHeight`: as large as fits, its shadow's room included, kept between
 * `minScale` and `maxScale`.
 */
export function stageScale(
  {
    width,
    height,
    minScale = MIN_SCALE,
    maxScale = MAX_SCALE,
    shadow = null,
  }: Omit<ScaledStageProps, "children" | "scale">,
  slotWidth: number,
  slotHeight: number,
): number {
  const space = shadow ? SHADOW_SPACE : 0;
  const fit = Math.min(
    slotWidth / (width + 2 * space),
    slotHeight / (height + 2 * space),
  );
  return Math.min(Math.max(fit, minScale), maxScale);
}

/** Re-rendering for a change this small buys nothing. */
const STEP = 0.0005;

interface ScaledStageProps {
  /** The size the template is authored at, in px. */
  width: number;
  height: number;
  minScale?: number;
  maxScale?: number;
  shadow?: CardShadow;
  /**
   * A scale worked out by the caller, for a slot whose size never changes
   * (the gallery's cards): no measuring, used as given.
   */
  scale?: number;
  children: ReactNode;
}

/**
 * Paints a fixed-size card at whatever size its slot allows.
 *
 * Shared on purpose: the same card has to serve the guest page, the host
 * editor, a dashboard thumbnail and the print preview, and only one of those
 * has any relationship to the viewport — so the stage measures its own
 * container and never asks how wide the window is.
 */
export function ScaledStage({
  width,
  height,
  minScale = MIN_SCALE,
  maxScale = MAX_SCALE,
  shadow = null,
  scale: fixed,
  children,
}: ScaledStageProps) {
  const slot = useRef<HTMLDivElement>(null);
  const [measured, setScale] = useState(0);
  const scale = fixed ?? measured;
  const space = shadow ? SHADOW_SPACE : 0;

  useMeasureEffect(() => {
    const node = slot.current;
    if (!node || fixed !== undefined) return;

    const measure = () => {
      const { clientWidth, clientHeight } = node;
      if (clientWidth === 0 || clientHeight === 0) return;

      const next = stageScale(
        { width, height, minScale, maxScale, shadow },
        clientWidth,
        clientHeight,
      );

      setScale((current) => (Math.abs(current - next) < STEP ? current : next));
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [width, height, shadow, minScale, maxScale, fixed]);

  const vars = {
    "--design-w": `${width}px`,
    "--design-h": `${height}px`,
    "--shadow-space": `${space}px`,
    "--scale": String(scale),
  } as CSSProperties;

  return (
    <div
      ref={slot}
      style={vars}
      data-measured={scale > 0}
      data-shadow={shadow ?? undefined}
      className={`stage ${INVITE_SCROLL}`}
    >
      <div className="frame">
        <div className="card">{children}</div>
      </div>
    </div>
  );
}
