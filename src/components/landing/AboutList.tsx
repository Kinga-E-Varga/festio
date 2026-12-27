"use client";

import { useId, useState, type ReactNode } from "react";
import { ABOUT_INNER, ABOUT_LINE, ABOUT_MORE } from "./styles";

/** One line of the list: its name, its sentence and its thing. */
export interface AboutLine {
  name: string;
  text: string;
  thing: ReactNode;
}

/**
 * About Festio's list: big lines in the tagline's letters, one open at a time,
 * each opening to one sentence and a thing to look at. All closed at the
 * start; a click opens one, at once, with no animation (a click on the open
 * one closes it). On hover a closed line moves a little.
 */
export function AboutList({ lines }: { lines: AboutLine[] }) {
  const [open, setOpen] = useState(-1);
  const id = useId();

  return (
    <ul className="border-t border-primary-800/25">
      {lines.map((line, i) => {
        const isOpen = open === i;
        const panel = `${id}-${i}`;
        return (
          <li
            key={line.name}
            data-open={isOpen || undefined}
            className="group border-b border-primary-800/25"
          >
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={panel}
              onClick={() => {
                setOpen(isOpen ? -1 : i);
              }}
              className={`${ABOUT_LINE} ${isOpen ? "text-accent-700" : "text-primary-800 hover:text-accent-700"}`}
            >
              <span
                className={`flex-1 landing-item transition-transform duration-500 ease-reveal ${isOpen ? "" : "group-hover/line:translate-x-2.5"}`}
              >
                {line.name}
              </span>
              <svg
                aria-hidden="true"
                viewBox="0 0 18 18"
                className="size-4 shrink-0 self-center fill-none stroke-current stroke-[1.3]"
              >
                <path d="M0 9h18" />
                <path
                  d="M9 0v18"
                  className="origin-center transition-transform duration-500 ease-reveal [transform-box:fill-box] group-data-open:scale-y-0"
                />
              </svg>
            </button>
            <div id={panel} className={ABOUT_MORE}>
              <div className={ABOUT_INNER}>
                <p className="max-w-[30rem] grow basis-[22rem] landing-text">
                  {line.text}
                </p>
                <div className="max-w-full">{line.thing}</div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
