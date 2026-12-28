import { longDate } from "@/modular/content";
import { Coupe, COUPE_COLORS, STARS } from "@/modular/sections/cover/Coupe";
import { FitWords } from "./FitWords";
import type { PrintCoverProps } from "./index";
import { PRINT_CAPS, PRINT_SERIF } from "./styles";
import { coverLines, Line, Names } from "./Words";

/* The stars over the page, clear of the glass and the words: x, y, size, turn. */
const PLACES = [
  [3.6, 10.5, 4, 8],
  [4.8, 52.5, 5.25, 16],
  [9.5, 72.4, 3.15, -6],
  [3, 90.3, 4, 12],
  [17.6, 75.6, 3.15, 4],
  [75.5, 8.9, 4, -10],
  [109.5, 11.5, 4, -12],
  [133.2, 10.5, 5.25, 10],
  [143.6, 39.9, 3.15, -4],
  [143.6, 75.6, 4, 14],
  [99.2, 98.7, 5.25, -8],
  [128.8, 87.1, 4, -16],
];

/** The glass on the left, the names beside it on two lines, both in the middle of the page's height. On the paper itself. */
export function Champagne({
  values,
  basics,
  language,
  tinted,
}: PrintCoverProps) {
  /* The small line and the names' mark a little softer than the rest. */
  const soft = tinted ? "text-(--m-accent-ink-muted)" : "text-(--paper-muted)";
  const { eyebrow, names, second } = coverLines(values, soft);
  const line = `${PRINT_SERIF} text-mm-[10.2] leading-[1.08] tracking-[-0.03em] italic`;
  return (
    <>
      <svg
        viewBox="0 0 148 105"
        className={`absolute inset-0 size-full fill-(--coupe-star) ${COUPE_COLORS}`}
      >
        {PLACES.map(([x, y, size, turn], index) => (
          <path
            key={index}
            /* A star is drawn 20 across. */
            transform={`translate(${x} ${y}) rotate(${turn}) scale(${size / 20})`}
            d={STARS[index % STARS.length]}
          />
        ))}
      </svg>
      {/* Its bubbles rise over the rim: rim to foot, it is the glass that is centred. */}
      <Coupe
        className="absolute top-0 left-7.5 h-88 w-auto"
        topBubble={false}
      />
      <FitWords className="top-15 left-73.5 h-75 w-68 justify-center">
        <Line className={`${PRINT_CAPS} mb-1.75 text-mm-[3] ${soft}`}>
          {eyebrow}
        </Line>
        <Names parts={names} stacked className={line} />
        <Line className={line}>{second}</Line>
        <Line
          className={`${PRINT_SERIF} mt-5.25 text-mm-[5.6] leading-[1.2] italic`}
        >
          {longDate(basics.date, language)}
        </Line>
      </FitWords>
    </>
  );
}
