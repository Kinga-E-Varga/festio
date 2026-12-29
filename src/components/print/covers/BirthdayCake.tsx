import { formatDay } from "@/lib/event";
import { text, yearOf } from "@/modular/content";
import { Mark } from "@/modular/Mark";
import { Bunting } from "@/modular/sections/cover/Bunting";
import { Cake } from "@/modular/sections/cover/Cake";
import { FitWords } from "./FitWords";
import type { PrintCoverProps } from "./index";
import { PRINT_CAPS, PRINT_SERIF } from "./styles";
import { coverLines, Line } from "./Words";

/**
 * Bunting, the names on a band, the cake on its floor and the date on a
 * ribbon beside it, with the details line: this cover's own place for it.
 * Its floor is the coloured paper's accent, and stays on white paper too.
 */
export function BirthdayCake({ values, basics, language }: PrintCoverProps) {
  const { names, second } = coverLines(values);
  const day = (options: Intl.DateTimeFormatOptions) =>
    formatDay(basics.date, language, options);
  const date = `${PRINT_SERIF} text-mm-[4.75] leading-[1.26]`;
  return (
    <div className="absolute inset-0">
      <div className="absolute -inset-3 bg-(--m-surface)" />
      <div className="absolute -inset-x-3 top-0 [--bunting-h:calc(20.5*var(--spacing))]">
        <Bunting />
      </div>
      <div className="absolute -inset-x-3 top-20 h-16.25 bg-(--m-secondary)" />
      <FitWords className="inset-x-8 top-20 h-14.25 justify-center text-center text-(--m-secondary-ink)">
        {names.length > 0 || second ? (
          <p
            data-line
            className={`${PRINT_SERIF} text-mm-[8.6] leading-[1.1] tracking-[-0.02em]`}
          >
            <Mark parts={[...names, second].filter(Boolean)} />
          </p>
        ) : null}
      </FitWords>
      <div className="absolute top-36.25 left-84.5 h-48.5 w-45 bg-(--m-tertiary) [clip-path:polygon(0_0,100%_0,100%_100%,50%_calc(100%-4*var(--spacing)),0_100%)]" />
      <FitWords className="top-38.25 left-87 h-41 w-40 justify-center text-center text-(--m-tertiary-ink)">
        <Line className={date}>{day({ weekday: "long" })}</Line>
        <Line className={date}>{day({ day: "numeric", month: "long" })}</Line>
        <Line className={date}>{String(yearOf(basics.date))}</Line>
        <Details>{text(values, "details").trim()}</Details>
      </FitWords>
      <div className="absolute -inset-x-3 -bottom-3 h-16.75 bg-(--m-accent)" />
      <Cake className="absolute top-32.75 left-24.5 h-67.75 w-auto" />
    </div>
  );
}

function Details({ children }: { children: string }) {
  return children ? (
    <>
      <span className="mx-auto mt-3 mb-2.5 h-[calc(0.35*var(--spacing))] w-5.25 bg-current opacity-45" />
      <Line
        className={`${PRINT_CAPS} text-mm-[3.1] whitespace-pre-line text-(--m-tertiary-ink-muted)`}
      >
        {children}
      </Line>
    </>
  ) : null;
}
