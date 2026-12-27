"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { useScrollPart } from "./useScrollPart";

/** The wolves start with the page's first scroll. */
const wolvesStart = () => 0;

/**
 * Widths in a wolf's height (`--hero-wolf`), as their pages are drawn: the
 * wolves (394 and 385 of 595.4), the room the cat keeps between them (its
 * page, 264 of 604, written in the pair's class too), and the wolves' gap at its widest (`--hero-wolf-gap`), which the
 * scroll takes 1.3 times (`--hero-wolf-travel`).
 */
const WOLVES_WIDE = (394 + 385) / 595.4;
const CAT_ROOM = 264 / 604;
const GAP_MOST = 0.22 * 1.3;

/** The cat only from `md` (768px), and only where it fits. */
const CAT_SCREEN = "(min-width: 768px)";

/**
 * The hero's two wolves, built from `art/landing/wolf-1.svg` and `wolf-2.svg`
 * in the app's pinks: one height (`--hero-wolf`), the space between them
 * from the screen's width (`--hero-wolf-gap`), the first wolf in front. At
 * the top of the page they hold hands (`--hero-wolf-meet`); the scroll moves
 * them apart, to 1.3 times that space once the page has scrolled `PART_RANGE` of a
 * screen: `useScrollPart` sets `--part` (0 to 1), and `--hero-wolf-travel` is how far they go. Where the screen is wide enough, from
 * `md`, the cat (`art/landing/cat.svg`) stands between them, nothing
 * overlapping once they part: at the top they reach just over its sides. On a phone the space is the
 * meeting, so nothing moves; with reduced motion they stay where they start.
 * Sizes in `globals.css`.
 */
export function HeroWolves() {
  const pair = useRef<HTMLDivElement>(null);
  const wolf = useRef<HTMLImageElement>(null);
  useScrollPart(pair, wolvesStart);

  /* The cat where the wolves, the cat's room and their widest gap fit side by side: `data-cat`. */
  useEffect(() => {
    const element = pair.current;
    const first = wolf.current;
    if (!element || !first) return;
    const fit = () => {
      const tall = first.offsetHeight;
      const need = tall * (WOLVES_WIDE + CAT_ROOM + GAP_MOST);
      const fits =
        window.matchMedia(CAT_SCREEN).matches && need <= element.clientWidth;
      element.toggleAttribute("data-cat", fits);
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  return (
    <div
      ref={pair}
      className="mt-(--hero-art-gap) flex w-full flex-1 items-start justify-center [--hero-wolf-space:calc(var(--hero-wolf-meet)+var(--hero-wolf-travel)*var(--part,0))] data-cat:[--hero-wolf-space:calc(var(--hero-wolf)*(264/604-0.08)+var(--hero-wolf-travel)*var(--part,0))]"
    >
      <div className="relative z-10 flex shrink-0">
        <Image
          ref={wolf}
          src="/landing/wolf-1.svg"
          alt=""
          width={394}
          height={595}
          unoptimized
          priority
          className="h-(--hero-wolf) w-auto"
        />
        {/*
         * The cat between them: its whole page as tall as a wolf's, the room
         * over it kept, so it sits small at their feet; its middle on the
         * middle of the space between them, which keeps its width, so the wolves
         * clear of it once they part; at the top of the page the wolves
         * reach over its sides, 0.04 of a wolf's height each, the cat in
         * front; the overlap goes as they part. Only where it fits (`data-cat`).
         */}
        <Image
          src="/landing/cat.svg"
          alt=""
          width={264}
          height={604}
          unoptimized
          className="absolute bottom-0 left-[calc(100%+var(--hero-wolf-space)/2)] hidden h-(--hero-wolf) w-auto max-w-none -translate-x-1/2 in-data-cat:block"
        />
      </div>
      {/* Its space from the first: the meeting at the top of the page, the gap once scrolled (`--part`, in `--hero-wolf-space`). */}
      <Image
        src="/landing/wolf-2.svg"
        alt=""
        width={385}
        height={595}
        unoptimized
        priority
        className="ml-(--hero-wolf-space) h-(--hero-wolf) w-auto"
      />
    </div>
  );
}
