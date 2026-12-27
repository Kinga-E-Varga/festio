"use client";

import { useRef, useState, type ReactNode } from "react";
import { CarouselControls } from "./CarouselControls";
import { STEPS } from "./styles";

/**
 * About Festio's steps (`STEPS`): from `lg` a plain list; below it one step
 * at a time, swiped sideways, the Templates carousel's arrows and dots under
 * it (`CarouselControls`): a dot brings its step, an arrow the next one round.
 */
export function StepSwipe({
  labels,
  children,
}: {
  /** The arrows' labels and each dot's: "Show step 3". */
  labels: { previous: string; next: string; show: string[] };
  /** The steps, one `li` each. */
  children: ReactNode;
}) {
  const row = useRef<HTMLOListElement>(null);
  const [shown, setShown] = useState(0);

  /** The step nearest the row's middle. */
  const follow = () => {
    const list = row.current;
    if (!list) return;
    const middle = list.scrollLeft + list.clientWidth / 2;
    const slides = Array.from(list.children) as HTMLElement[];
    const distance = (slide: HTMLElement) =>
      Math.abs(slide.offsetLeft + slide.offsetWidth / 2 - middle);
    setShown(
      slides.reduce(
        (best, slide, i) =>
          distance(slide) < distance(slides[best]) ? i : best,
        0,
      ),
    );
  };

  const bring = (i: number) => {
    const list = row.current;
    const slide = list?.children[i] as HTMLElement | undefined;
    if (!list || !slide) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollTo({
      left: slide.offsetLeft - (list.clientWidth - slide.offsetWidth) / 2,
      behavior: still ? "auto" : "smooth",
    });
  };

  const count = labels.show.length;

  return (
    <>
      <ol ref={row} onScroll={follow} className={STEPS}>
        {children}
      </ol>
      {/* The arrows as far under the words as the picture's frame is over them (`STEP_ROW`'s gap, 40px): they sit 15px down in their 44px place to press, so 40px − 15px. */}
      <CarouselControls
        shown={shown}
        labels={labels}
        onTurn={(by) => bring((shown + by + count) % count)}
        onShow={bring}
        className="mt-[25px] lg:hidden"
      />
    </>
  );
}
