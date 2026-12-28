"use client";

import { type ReactNode, useLayoutEffect, useRef } from "react";
import { onFontsLoaded } from "../onFontsLoaded";

/** The sizes tried, the design's own first, down to a third of it. */
const SCALES = Array.from({ length: 15 }, (_, step) => 1 - step * 0.05);

/**
 * A cover's words in the box the design gives them, at the design's own size
 * (`text-mm-[…]`) unless the host's are too long for it. A line marked
 * `data-line` shrinks alone until its longest word fits the width
 * (`--line-fit`); then all of them together until they fit the height
 * (`--fit`). All sizes follow the page's width, so what fits here fits at
 * any size. Measured again once the fonts are in.
 */
export function FitWords({
  className,
  children,
}: {
  /** The box's place, size and alignment. */
  className: string;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const fit = () => {
      const [outer, inner] = [box.current, words.current];
      if (!outer || !inner) return;
      outer.style.removeProperty("--fit");
      for (const line of inner.querySelectorAll<HTMLElement>("[data-line]")) {
        shrink(
          line,
          "--line-fit",
          () => line.scrollWidth <= line.clientWidth + 1,
        );
      }
      shrink(
        outer,
        "--fit",
        () => inner.offsetHeight <= outer.clientHeight + 1,
      );
    };
    fit();
    return onFontsLoaded(fit);
  }, [children]);

  return (
    <div
      ref={box}
      className={`absolute flex flex-col [overflow-wrap:normal] ${className}`}
    >
      <div ref={words} className="flex w-full min-w-0 flex-col">
        {children}
      </div>
    </div>
  );
}

/** Sets `property` to the largest scale at which `fits`, the smallest when none does. */
function shrink(element: HTMLElement, property: string, fits: () => boolean) {
  for (const scale of SCALES) {
    element.style.setProperty(property, String(scale));
    if (fits()) return;
  }
}
