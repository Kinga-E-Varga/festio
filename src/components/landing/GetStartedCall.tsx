"use client";

import { type ReactNode, useRef } from "react";
import { GetStartedMonkeys } from "./GetStartedMonkeys";
import { HERO_BUTTON } from "./styles";
import { PART_RANGE, useScrollPart } from "./useScrollPart";
import { Link } from "@/i18n/navigation";

/** Where the button's middle stands when the monkeys meet, from the screen's top: its middle, most of them in sight under it. */
const MEET_AT = 0.5;

/** The scroll at which they start, so they meet with the button (the first thing here) at `MEET_AT`, or sooner where the page would end first. */
function callStart(element: HTMLElement) {
  const box = (element.firstElementChild ?? element).getBoundingClientRect();
  const screen = window.innerHeight;
  const meet = window.scrollY + box.top + box.height / 2 - screen * MEET_AT;
  const pageEnd = document.documentElement.scrollHeight - screen;
  return Math.min(meet, pageEnd) - screen * PART_RANGE;
}

/**
 * Get started's Create event and the two monkeys under it, which come
 * together as the page scrolls (`useScrollPart`), timed by where the
 * button stands. The button itself stays still.
 */
export function GetStartedCall({ children }: { children: ReactNode }) {
  const call = useRef<HTMLDivElement>(null);
  useScrollPart(call, callStart);

  return (
    <div ref={call} className="flex w-full flex-col items-center">
      <Link href="/create" className={`mt-under-title ${HERO_BUTTON}`}>
        {children}
      </Link>
      <GetStartedMonkeys className="mt-under-title" />
    </div>
  );
}
