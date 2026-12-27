import { type RefObject, useEffect } from "react";

/** How much of the screen's height the page scrolls while a pair moves: the wolves apart, the monkeys together. */
export const PART_RANGE = 0.5;

/**
 * Sets `--part` (0 to 1) on a pair of drawings as the page scrolls: 0 until
 * the scroll reaches `startOf` (in px from the page's top), 1 once it has gone
 * `PART_RANGE` of a screen further. With reduced motion it is never set.
 * `startOf` is a function outside the component, so the listeners stay put.
 */
export function useScrollPart(
  pair: RefObject<HTMLElement | null>,
  startOf: (element: HTMLElement) => number,
) {
  useEffect(() => {
    const element = pair.current;
    if (!element) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const follow = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const gone = window.scrollY - startOf(element);
        const part = Math.min(
          Math.max(gone / (window.innerHeight * PART_RANGE), 0),
          1,
        );
        element.style.setProperty("--part", String(part));
      });
    };
    follow();
    window.addEventListener("scroll", follow, { passive: true });
    window.addEventListener("resize", follow);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", follow);
      window.removeEventListener("resize", follow);
    };
  }, [pair, startOf]);
}
