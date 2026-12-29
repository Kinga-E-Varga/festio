import { longDate, text } from "@/modular/content";
import { Mark } from "@/modular/Mark";
import { Drawing } from "./Drawing";
import { FitWords } from "./FitWords";
import type { PrintCoverProps } from "./index";
import { PRINT_CAPS, PRINT_SERIF } from "./styles";
import { coverLines, Line } from "./Words";

/** How many dots go round the frame inside the border, a little under 2 mm apart. */
const DOTS = 232;

/** A thick border to the page's edges, a dotted frame inside it; on the paper the heading, the drawing, the names on a ribbon and the date. */
export function Playbill({ values, basics, language }: PrintCoverProps) {
  const { eyebrow, names } = coverLines(values);
  return (
    <div className="absolute inset-0">
      <div className="absolute -inset-3 bg-(--paper-secondary)" />
      <div className="absolute inset-7 bg-(--paper)" />
      <svg
        viewBox="0 0 148 105"
        className="absolute inset-0 size-full fill-none stroke-(--paper-secondary) stroke-[0.62] [stroke-dasharray:0_1] [stroke-linecap:round]"
      >
        <rect x="9" y="9" width="130" height="87" pathLength={DOTS} />
      </svg>
      <FitWords className="inset-x-15 top-13 h-21 justify-center text-center">
        <Line className={`${PRINT_CAPS} mb-1 text-mm-[2.8]`}>{eyebrow}</Line>
        <Line
          className={`${PRINT_SERIF} text-mm-[7.9] leading-none text-(--paper-secondary) uppercase`}
        >
          {text(values, "kicker").trim()}
        </Line>
      </FitWords>
      <Drawing values={values} className="top-35.5 left-14 size-58" />
      <FitWords className="top-37 left-75 h-51 w-61 items-center justify-center text-center">
        <Ribbon>{names}</Ribbon>
        <p
          className={`${PRINT_CAPS} mx-auto mt-5.5 border-y-[length:calc(0.8*var(--spacing))] border-double border-(--paper-ink) px-4 py-1.75 text-mm-[3.6]`}
        >
          {longDate(basics.date, language)}
        </p>
      </FitWords>
    </div>
  );
}

/** The names on their swallowtail ribbon, as wide as they need, the first on its own line. */
function Ribbon({
  children,
}: {
  children: ReturnType<typeof coverLines>["names"];
}) {
  if (children.length === 0) return null;
  const [first, ...rest] = children;
  return (
    <div
      className={`${PRINT_SERIF} mx-auto max-w-full bg-(--paper-accent) px-7.5 py-2.25 text-(--m-accent-ink) [clip-path:polygon(0_0,100%_0,calc(100%-3.6*var(--spacing))_50%,100%_100%,0_100%,calc(3.6*var(--spacing))_50%)] dark-palette:text-(--m-ink)`}
    >
      <p data-line className="text-mm-[8] leading-[1.12]">
        <span className="block">{first}</span>
        <Mark parts={rest} />
      </p>
    </div>
  );
}
