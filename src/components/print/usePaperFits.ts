import { type RefObject, useLayoutEffect, useRef, useState } from "react";
import type { PaperFits, PaperPageId } from "@/lib/concertina";
import { onFontsLoaded } from "./onFontsLoaded";

/** How far a page's lettering may shrink, step by step: at the last, its small capitals print at about 7 pt. */
const SCALES = [1, 0.95, 0.9, 0.85, 0.8];
/** A page too long at any size is still shown, at the smallest, the panel saying so. */
const SMALLEST_SCALE = SCALES[SCALES.length - 1];

/** The lettering's size on the whole card: the fullest of its pages'. */
export function stripScale(pages: PaperPageId[], fits: PaperFits): number {
  return Math.min(
    ...pages.map((id) =>
      fits[id] === null ? SMALLEST_SCALE : (fits[id] ?? 1),
    ),
  );
}

/**
 * How each page fits its words. The caller draws every page once, unseen, in
 * the returned box, each in a `.strip-face` marked `data-page`; one taller
 * than its face is tried smaller. Sizes are all in `em`, so what fits there
 * fits at any size. Measured again when `redo` changes and once the fonts
 * are in.
 */
export function usePaperFits(
  redo: unknown,
): [RefObject<HTMLDivElement | null>, PaperFits] {
  const box = useRef<HTMLDivElement>(null);
  const [fits, setFits] = useState<PaperFits>({});

  useLayoutEffect(() => {
    const measure = () => {
      if (!box.current) return;
      const next: PaperFits = {};
      for (const face of box.current.querySelectorAll<HTMLElement>(
        "[data-page]",
      )) {
        next[face.dataset.page as PaperPageId] = fitOf(face);
      }
      setFits((was) =>
        JSON.stringify(was) === JSON.stringify(next) ? was : next,
      );
    };
    measure();
    return onFontsLoaded(measure);
  }, [redo]);

  return [box, fits];
}

/** The largest scale the face's page fits at, null for none. */
function fitOf(face: HTMLElement): number | null {
  const fit = SCALES.find((scale) => {
    face.style.setProperty("--paper-scale", String(scale));
    return (
      face.scrollHeight <= face.clientHeight + 1 &&
      face.scrollWidth <= face.clientWidth + 1
    );
  });
  face.style.removeProperty("--paper-scale");
  return fit ?? null;
}
