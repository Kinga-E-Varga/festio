import { type RefObject, useLayoutEffect, useRef } from "react";
import { PAPER_TITLE_LARGE } from "./paper";
import { onFontsLoaded } from "./onFontsLoaded";

/** More lines than this and a title reads better a size down. */
const LINES_MAX = 2;

/**
 * The titles in the returned box (`data-title`, `PAPER_TITLE`), all as
 * large as a half page's title when the page has room, none over two lines
 * or with a word broken; else a name's. Worked out for the page at its full lettering,
 * whatever `usePaperFits` shrinks it to, so the page measured and the page
 * shown agree.
 */
export function useTitleFit(redo: unknown): RefObject<HTMLDivElement | null> {
  const box = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const fit = () => {
      if (box.current) fitTitles(box.current);
    };
    fit();
    return onFontsLoaded(fit);
  }, [redo]);

  return box;
}

function fitTitles(box: HTMLElement) {
  const face = box.closest<HTMLElement>(".strip-face");
  if (!face) return;
  const titles = [...box.querySelectorAll<HTMLElement>("[data-title]")];
  const scale = face.style.getPropertyValue("--paper-scale");
  face.style.setProperty("--paper-scale", "1");
  /* A word too wide sticks out, so it is seen, instead of breaking. */
  for (const title of titles) title.style.overflowWrap = "normal";

  box.style.setProperty("--title-size", PAPER_TITLE_LARGE);
  const fits =
    face.scrollHeight <= face.clientHeight + 1 && titles.every(readsWell);

  if (!fits) box.style.removeProperty("--title-size");
  for (const title of titles) title.style.overflowWrap = "";
  if (scale) face.style.setProperty("--paper-scale", scale);
  else face.style.removeProperty("--paper-scale");
}

function readsWell(title: HTMLElement): boolean {
  const line = parseFloat(getComputedStyle(title).lineHeight);
  return (
    title.scrollWidth <= title.clientWidth + 1 &&
    title.offsetHeight < line * (LINES_MAX + 0.5)
  );
}
