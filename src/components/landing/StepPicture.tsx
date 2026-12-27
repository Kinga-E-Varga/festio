"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { STEP_PICTURE, STEP_THING } from "./styles";

/**
 * How far a picture's shadow (`--shadow-lift`: 14px down, a 28px blur, 14px
 * in) reaches past it, in its own px: below, its offset plus its blur less
 * its spread; at each side, its blur less its spread. From `lg` the box holds
 * it, so the room under a picture starts where its shadow ends; in the swipe
 * view below it the picture stands on the box's foot, its shadow in the room
 * under it (`STEP_ROW`'s gap).
 */
const SHADOW_BELOW = 28;
const SHADOW_SIDE = 14;

/** `lg`, where the steps are rows (`STEPS`). */
const ROWS = "(min-width: 64rem)";

/**
 * A step's picture (`AboutFestio`), scaled to fill the same box whatever its
 * own size (as large as fits its width and height), so every step's picture
 * reads the same size. The scale goes to `--fit`, its shadow's reach under
 * it to `--fit-foot` (`STEP_THING`).
 */
export function StepPicture({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const thing = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const room = box.current;
    const drawn = thing.current;
    if (!room || !drawn) return;
    const rows = window.matchMedia(ROWS);
    const fit = () => {
      const below = rows.matches ? SHADOW_BELOW : 0;
      const scale = Math.min(
        room.clientWidth / (drawn.offsetWidth + 2 * SHADOW_SIDE),
        room.clientHeight / (drawn.offsetHeight + below),
      );
      if (!Number.isFinite(scale)) return;
      room.style.setProperty("--fit", String(scale));
      room.style.setProperty("--fit-foot", `${below * scale}px`);
    };
    const watch = new ResizeObserver(fit);
    watch.observe(room);
    watch.observe(drawn);
    return () => watch.disconnect();
  }, []);

  return (
    <div ref={box} className={STEP_PICTURE}>
      <div ref={thing} className={STEP_THING}>
        {children}
      </div>
    </div>
  );
}
