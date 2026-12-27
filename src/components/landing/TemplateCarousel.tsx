"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type TransitionEvent,
} from "react";
import { Link } from "@/i18n/navigation";
import { CarouselControls } from "./CarouselControls";
import {
  CAROUSEL_CARD,
  CAROUSEL_SLIDE,
  CAROUSEL_TRACK,
  TEMPLATE_WIDTH,
} from "./styles";

/** How long each template stays in front before the next comes round, in ms. */
const TURN_MS = 4000;

/** How far a drag must go to turn by one even if it is short of half a template, in px. */
const FLICK = 40;

/** A drag shorter than this is still a click on the template, in px. */
const CLICK_SLOP = 5;

/** How many templates' worth of slides each side of the front, so a wide screen is always full. */
const REACH = 8;

/** How close to the row's end the front may come, in templates: what a wide screen shows beside it. */
const EDGE = 4;

interface Slide {
  id: string;
  /** The template's name: the slide's link names it, as it has no words of its own. */
  name: string;
  picture: ReactNode;
}

/**
 * Templates in a loop: the front one in the middle, full size, the others
 * smaller the further out they are, the gaps between them all the same
 * (each takes its shrunk width, `CAROUSEL_SLIDE`); after the last the first comes
 * round again, both ways. It turns by itself every `TURN_MS`, held while
 * the pointer or focus is on it, and not at all when motion is turned
 * down. Drag, the arrows or the dots turn it too.
 *
 * The slides are the templates repeated (`copies`); a turn glides, then,
 * once it is far from the middle copy, it jumps back there unseen.
 */
export function TemplateCarousel({
  slides,
  labels,
}: {
  slides: Slide[];
  labels: { region: string; previous: string; next: string; show: string[] };
}) {
  const count = slides.length;
  const copies = 2 * Math.ceil(REACH / count) + 1;
  const home = Math.floor(copies / 2) * count;

  const [index, setIndex] = useState(home);
  /* Off for the jump back to the middle copy and while dragging: no glide. */
  const [glide, setGlide] = useState(true);
  const [held, setHeld] = useState(false);
  const view = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef({ down: false, x: 0, dx: 0, moved: false });
  const at = useRef(index);

  /*
   * The row's gap and each place's width around `front`: a place is the
   * front's width times its `--s` (`CAROUSEL_SLIDE`), read off the slides
   * 0 to 3 away, the same beyond.
   */
  const measure = useCallback((front: number) => {
    const row = track.current;
    if (!row) return null;
    const kids = row.children;
    const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
    const scales = [0, 1, 2, 3].map((d) => {
      const slide = kids[front + d] ?? kids[front - d];
      return slide
        ? parseFloat(getComputedStyle(slide).getPropertyValue("--s")) || 1
        : 1;
    });
    const width = (i: number) =>
      TEMPLATE_WIDTH * scales[Math.min(Math.abs(i - front), 3)];
    return { gap, width };
  }, []);

  /* The front slide's middle on the view's middle, `dx` along while dragging. */
  const place = useCallback(
    (front: number, dx = 0) => {
      const box = view.current;
      const size = measure(front);
      if (!box || !track.current || !size) return;
      let left = 0;
      for (let i = 0; i < front; i++) left += size.width(i) + size.gap;
      const x = box.clientWidth / 2 - left - size.width(front) / 2 + dx;
      track.current.style.transform = `translateX(${x}px)`;
    },
    [measure],
  );

  /*
   * With no glide (motion turned down) nothing ends to `settle`, so it goes
   * straight to the middle copy. Else presses faster than the glide stop
   * short of the row's end until it has settled.
   */
  const turn = useCallback(
    (by: number) => {
      const still = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      setGlide(true);
      setIndex((front) => {
        const next = front + by;
        return still
          ? home + ((((next - home) % count) + count) % count)
          : Math.min(Math.max(next, EDGE), copies * count - 1 - EDGE);
      });
    },
    [home, count, copies],
  );

  useLayoutEffect(() => {
    at.current = index;
    place(index);
  }, [index, place]);

  useEffect(() => {
    const refit = () => place(at.current);
    window.addEventListener("resize", refit);
    return () => window.removeEventListener("resize", refit);
  }, [place]);

  useEffect(() => {
    if (held || window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const timer = window.setInterval(() => {
      if (!document.hidden && !drag.current.down) turn(1);
    }, TURN_MS);
    return () => window.clearInterval(timer);
  }, [held, turn]);

  useEffect(() => {
    const up = () => {
      const state = drag.current;
      if (!state.down) return;
      state.down = false;
      const size = measure(at.current);
      const by = size ? size.width(at.current + 1) + size.gap : 1;
      const steps =
        Math.round(-state.dx / by) ||
        (Math.abs(state.dx) > FLICK ? -Math.sign(state.dx) : 0);
      setGlide(true);
      place(at.current);
      if (steps) turn(steps);
    };
    const move = (event: PointerEvent) => {
      const state = drag.current;
      if (!state.down) return;
      /* Let go where the page wasn't told (a menu was open): the drag is over. */
      if (event.buttons === 0) {
        up();
        return;
      }
      state.dx = event.clientX - state.x;
      if (Math.abs(state.dx) > CLICK_SLOP) state.moved = true;
      place(at.current, state.dx);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [place, measure, turn]);

  /* Back to the middle copy once a turn has ended far from it. */
  const settle = (event: TransitionEvent) => {
    if (event.target !== track.current) return;
    const off = index - home;
    if (Math.abs(off) < count) return;
    setGlide(false);
    setIndex(home + (((off % count) + count) % count));
  };

  const shown = (((index - home) % count) + count) % count;
  const showSlide = (target: number) => {
    let by = target - shown;
    if (by > count / 2) by -= count;
    if (by < -count / 2) by += count;
    if (by) turn(by);
  };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={labels.region}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <div
        ref={view}
        className="mt-carousel cursor-grab touch-pan-y select-none active:cursor-grabbing"
        onPointerDown={(event) => {
          if (event.button !== 0 || !event.isPrimary) return;
          drag.current = {
            down: true,
            x: event.clientX,
            dx: 0,
            moved: false,
          };
          setGlide(false);
        }}
        onClickCapture={(event) => {
          if (!drag.current.moved) return;
          event.preventDefault();
          event.stopPropagation();
          drag.current.moved = false;
        }}
        onDragStart={(event) => event.preventDefault()}
      >
        <div
          ref={track}
          data-glide={glide || undefined}
          onTransitionEnd={settle}
          style={{ "--template": `${TEMPLATE_WIDTH}px` } as CSSProperties}
          className={CAROUSEL_TRACK}
        >
          {Array.from({ length: copies }, () => slides)
            .flat()
            .map((slide, i) => (
              <Link
                key={i}
                href={`/templates/${slide.id}`}
                /* Every one opens its template on a click; only the front one is in the tab order and read out, the rest are copies. */
                tabIndex={i === index ? undefined : -1}
                aria-hidden={i !== index || undefined}
                data-away={Math.min(Math.abs(i - index), 3)}
                aria-label={slide.name}
                className={CAROUSEL_SLIDE}
              >
                <span className={CAROUSEL_CARD}>{slide.picture}</span>
              </Link>
            ))}
        </div>
      </div>
      {/*
       * The arrows as far under the front template as See all templates is over it
       * (`mt-carousel`, 48px to 68px), its shadow counted in that room: they sit 15px down in their
       * 44px place to press, so that room less 15px.
       */}
      <CarouselControls
        shown={shown}
        labels={labels}
        onTurn={turn}
        onShow={showSlide}
        className="mt-[calc(var(--spacing-carousel)-15px)]"
      />
    </div>
  );
}
