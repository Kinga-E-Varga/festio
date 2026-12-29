import { CARD_INKS, CARD_STAGE } from "@/modular/sections/cover/card";
import { AMPERSAND_INK } from "@/modular/styles";
import { dateParts } from "@/modular/content";
import { FitWords } from "./FitWords";
import type { PrintCoverProps } from "./index";
import { PRINT_CAPS, PRINT_SERIF } from "./styles";
import { coverLines, Line, Names } from "./Words";

const NUMBER = "leading-[0.75] font-semibold tracking-[0.02em] tabular-nums";
const RULE = "h-0.25 w-18 bg-current";

/**
 * The whole page one ticket: its two parts inside a border as thick as the
 * gap between them. In the ticket's own colours whatever the paper, a dark
 * palette's turned to the card's (`CARD_INKS`), as online.
 */
export function Ticket({ values, basics, language }: PrintCoverProps) {
  const { eyebrow, names, second } = coverLines(values, AMPERSAND_INK);
  const { year, dayMonth, yearFirst } = dateParts(basics.date, language);
  const small = <p className={`${NUMBER} text-mm-[9.2]`}>{year}</p>;
  return (
    <div className={CARD_STAGE}>
      <div className={`absolute inset-0 text-(--m-ink) ${CARD_INKS}`}>
        <div className="absolute -inset-3 bg-(--m-secondary)" />
        <div className="absolute top-7 left-7 h-91 w-96 bg-(--m-surface) dark-palette:bg-(--m-surface-alt)">
          <div className="absolute inset-1.5 border-[length:calc(0.25*var(--spacing))] border-(--m-ink)" />
          {eyebrow ? (
            <>
              <div className="absolute inset-x-3.75 top-3.75 h-11 bg-(--m-ink)" />
              <FitWords className="inset-x-6 top-3.75 h-11 justify-center text-center text-(--m-surface) dark-palette:text-(--m-surface-alt)">
                <Line className={`${PRINT_CAPS} text-mm-[4.1] leading-[1.2]!`}>
                  {eyebrow}
                </Line>
              </FitWords>
            </>
          ) : null}
          <FitWords
            className={`inset-x-7 bottom-3.75 justify-center text-center ${eyebrow ? "top-17" : "top-3.75"}`}
          >
            <Names
              parts={names}
              stacked
              className={`${PRINT_SERIF} text-mm-[18] leading-[0.98] tracking-[-0.02em] italic`}
            />
            <Line
              className={`${PRINT_SERIF} mt-2.25 text-mm-[6.8] leading-[1.2] text-(--m-ink-muted) italic`}
            >
              {second}
            </Line>
          </FitWords>
        </div>
        <div className="absolute top-7 left-110 flex h-91 w-31 flex-col items-center justify-center gap-5.5 border-[length:calc(0.4*var(--spacing))] border-current text-(--m-surface) dark-palette:text-(--card-paper)">
          {yearFirst ? (
            <>
              {small}
              <span className={RULE} />
            </>
          ) : null}
          <p className={`${NUMBER} text-mm-[19]`}>{dayMonth[0]}</p>
          <span className={RULE} />
          <p className={`${NUMBER} text-mm-[19]`}>{dayMonth[1]}</p>
          {yearFirst ? null : (
            <>
              <span className={RULE} />
              {small}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
