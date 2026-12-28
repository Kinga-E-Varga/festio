"use client";

import { useLayoutEffect, useRef } from "react";
import { PAPER_TEXT } from "./paper";
import { onFontsLoaded } from "./onFontsLoaded";

/** How far the words may shrink to keep a line whole; one that needs more wraps instead. */
const SMALLEST = 0.75;
/** With the page to themselves, how much larger they may be: a page title's size (`PAPER_HEADING`, 2.2 to their 1.7), else the first that fits the height, the lines wrapping evenly. */
const LARGER = [2.2 / 1.7, 1.15, 1.1, 1.05];
/** A letter's average width, in `em`: a font wider than this (Bevan, Bungee) starts as much smaller. */
const WIDEST = 0.58;

/**
 * The host's own words, each line they wrote kept on one line: a little too
 * wide, and all of them shrink together until it fits. Only a line far too
 * long wraps. Worked out for the page at its full lettering, whatever
 * `usePaperFits` shrinks it to, so the page measured and the page shown
 * agree.
 */
export function HostWords({
  text,
  size,
  alone = false,
}: {
  text: string;
  /** Their size and line height, when every line fits. */
  size: string;
  /** Nothing else is on the page: they grow to fill it. */
  alone?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const fit = () => {
      if (box.current) fitWords(box.current, alone);
    };
    fit();
    return onFontsLoaded(fit);
  }, [text, alone]);

  if (!text.trim()) return null;
  return (
    <div ref={box} className={`${PAPER_TEXT} ${size} w-full`}>
      <p className="text-[calc(1em*var(--words-fit,1))]">
        {text
          .trim()
          .split("\n")
          .map((line, index) => (
            <span key={index} className="block min-h-[1lh]">
              {line}
            </span>
          ))}
      </p>
    </div>
  );
}

/** The size the words start from: 1, less in a very wide font. */
function startOf(box: HTMLElement): number {
  const pen = document.createElement("canvas").getContext("2d");
  if (!pen) return 1;
  pen.font = `100px ${getComputedStyle(box).fontFamily}`;
  const letter = pen.measureText("abcdefghijklmnopqrstuvwxyz").width / 2600;
  return Math.min(1, WIDEST / letter);
}

function fitWords(box: HTMLElement, alone: boolean) {
  const face = box.closest<HTMLElement>(".strip-face");
  if (!face) return;
  const scale =
    Number(getComputedStyle(face).getPropertyValue("--paper-scale")) || 1;
  /* The padding shrinks with the lettering: at full size there is less room. */
  const padding = (face.clientWidth - box.clientWidth) / scale;
  const room = face.clientWidth - padding - 1;
  const start = startOf(box);
  const smallest = start * SMALLEST;
  box.style.setProperty("--words-fit", "1");
  const lines = [...box.querySelectorAll<HTMLElement>("span")];
  if (alone) {
    for (const line of lines) line.style.whiteSpace = "";
    const height = (face.clientHeight - padding) * scale;
    for (const larger of LARGER) {
      box.style.setProperty("--words-fit", String(larger));
      if (box.offsetHeight <= height && box.scrollWidth <= box.clientWidth) {
        return;
      }
    }
    box.style.setProperty("--words-fit", "1");
  }
  for (const line of lines) {
    line.style.whiteSpace = "nowrap";
    line.style.width = "max-content";
  }
  const fits = lines.map((line) =>
    Math.min(start, (room * scale) / Math.max(1, line.offsetWidth)),
  );
  const whole = lines.filter((_, index) => fits[index] >= smallest);
  let fit = Math.min(start, ...fits.filter((each) => each >= smallest));
  box.style.setProperty("--words-fit", String(fit));
  /* Letters don't shrink quite evenly: a last touch where one is still over. */
  while (
    fit > smallest - 0.05 &&
    whole.some((line) => line.offsetWidth > room * scale)
  ) {
    fit -= 0.01;
    box.style.setProperty("--words-fit", String(fit));
  }
  for (const line of lines) {
    line.style.width = "";
    if (!whole.includes(line)) line.style.whiteSpace = "";
  }
}
