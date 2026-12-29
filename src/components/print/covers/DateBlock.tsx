import { imageSrc, text } from "@/modular/content";
import { WashedPhoto } from "@/modular/WashedPhoto";
import { SERIF } from "@/modular/styles";
import { dateParts } from "@/modular/content";
import { FitWords } from "./FitWords";
import type { PrintCoverProps } from "./index";
import { PRINT_SERIF } from "./styles";
import { coverLines, Line, Names } from "./Words";

/** The photo on the left half, the date on a block across its edge near the top, the names beside it. On the paper itself. */
export function DateBlock({ values, basics, language }: PrintCoverProps) {
  const photo = imageSrc(text(values, "photo"));
  const { names, second } = coverLines(values);
  const { year, dayMonth, yearFirst } = dateParts(basics.date, language);
  const digits = yearFirst ? [year, ...dayMonth] : [...dayMonth, year];
  return (
    <>
      <div className="absolute -inset-y-3 -left-3 isolate w-77 overflow-hidden bg-(--m-accent)">
        {photo ? (
          <WashedPhoto src={photo} sizes="300px" ground="surface" />
        ) : null}
      </div>
      <p
        className={`${SERIF} absolute top-7 left-62 flex h-20 w-74 items-center justify-center gap-[0.5em] bg-(--m-secondary) text-mm-[11] leading-none tracking-[0.02em] text-(--m-secondary-ink)`}
      >
        {digits.map((part, index) => (
          <span key={index}>{part}</span>
        ))}
      </p>
      <FitWords className="top-31 left-78 h-69 w-66 justify-center text-center">
        <Names
          parts={names}
          stacked
          className={`${PRINT_SERIF} text-mm-[15] leading-none tracking-[-0.02em] text-(--paper-secondary)`}
        />
        <Line
          className={`${PRINT_SERIF} text-mm-[10.8] leading-[1.06] tracking-[-0.02em] text-(--paper-accent)`}
        >
          {second}
        </Line>
      </FitWords>
    </>
  );
}
