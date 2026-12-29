import { dayOfMonth, longDate, romanMonth, yearOf } from "@/modular/content";
import { Drawing } from "./Drawing";
import { FitWords } from "./FitWords";
import type { PrintCoverProps } from "./index";
import { PRINT_CAPS, PRINT_SERIF } from "./styles";
import { coverLines, Line, Names } from "./Words";

const RULE =
  "h-[calc(0.15*var(--spacing))] w-5 shrink bg-(--paper-secondary) opacity-60";

/** A thick border to the page's edges; inside it, on the paper, the drawing with the postmark in the corner, and the names beside it. */
export function Stamp({ values, basics, language }: PrintCoverProps) {
  const { eyebrow, names, second } = coverLines(
    values,
    "text-(--paper-secondary)",
  );
  return (
    <div className="absolute inset-0">
      <div className="absolute -inset-3 bg-(--paper-accent)" />
      <div className="absolute inset-7 bg-(--paper)" />
      <div className="absolute inset-8.75 border-[length:calc(0.35*var(--spacing))] border-(--paper-accent)" />
      <Drawing values={values} className="top-19 left-18 h-68.5 w-57.25" />
      <div className="absolute top-8 left-5.25 grid size-31 -rotate-12 place-items-center rounded-full border-[length:calc(0.42*var(--spacing))] border-current text-(--paper-secondary) opacity-75 before:absolute before:inset-1.25 before:rounded-full before:border-[length:calc(0.22*var(--spacing))] before:border-current">
        <p
          className={`${PRINT_SERIF} text-center text-mm-[4.5] leading-[1.25] tracking-[0.12em]`}
        >
          {dayOfMonth(basics.date)} {romanMonth(basics.date)}
          <br />
          {yearOf(basics.date)}
        </p>
      </div>
      <FitWords className="top-19 left-76.5 h-67 w-60 justify-center text-center">
        <Line
          className={`${PRINT_CAPS} mb-2.5 text-mm-[3.3] text-(--paper-muted)`}
        >
          {eyebrow}
        </Line>
        <Names
          parts={names}
          stacked
          className={`${PRINT_SERIF} text-mm-[10.8] leading-[1.05]`}
        />
        <Line
          className={`${PRINT_SERIF} text-mm-[5.7] leading-[1.2] text-(--paper-muted) italic`}
        >
          {second}
        </Line>
        <div className="mt-3.75 flex items-center justify-center gap-2.5">
          <span className={RULE} />
          <p
            className={`${PRINT_CAPS} text-mm-[3.5] whitespace-nowrap text-(--paper-accent)`}
          >
            {longDate(basics.date, language)}
          </p>
          <span className={RULE} />
        </div>
      </FitWords>
    </div>
  );
}
