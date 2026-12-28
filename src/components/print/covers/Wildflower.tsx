import { longDate } from "@/modular/content";
import { Diamonds, FLOWER_CORNER } from "@/modular/sections/cover/Flowers";
import { FitWords } from "./FitWords";
import type { PrintCoverProps } from "./index";
import { PRINT_CAPS, PRINT_SERIF } from "./styles";
import { coverLines, Line, Names } from "./Words";

const RULE = "h-0.25 w-9.5 bg-current";

/** The flower corners round a thin frame, the names between them. On the paper itself, 4 mm in: a cut a little off never reaches a flower. */
export function Wildflower({ values, basics, language }: PrintCoverProps) {
  const { eyebrow, names, second, named } = coverLines(
    values,
    "text-(--paper-secondary)",
  );
  const flowers = `${FLOWER_CORNER} w-80`;
  return (
    <>
      <div className="absolute inset-7.5 border-[length:calc(0.3*var(--spacing))] border-(--paper-secondary)" />
      <div className={`${flowers} top-4 right-4 rotate-180`} />
      <div className={`${flowers} bottom-4 left-4`} />
      <FitWords className="inset-x-24 top-24 h-57 justify-center text-center">
        {/* With names off there is no secondary "&": the small line takes that colour, as online. */}
        <Line
          className={`${PRINT_CAPS} mb-0.5 text-mm-[3.1] ${named ? "text-(--paper-accent)" : "text-(--paper-secondary)"}`}
        >
          {eyebrow}
        </Line>
        <Names
          parts={names}
          className={`${PRINT_SERIF} text-mm-[15.5] leading-none tracking-[-0.03em] italic`}
        />
        <Line className={`${PRINT_SERIF} text-mm-[7.6] leading-[1.1] italic`}>
          {second}
        </Line>
        <div className="mt-2.5 mb-2 flex items-center justify-center gap-1 text-(--paper-accent)">
          <span className={RULE} />
          <Diamonds className="h-2 w-7" />
          <span className={RULE} />
        </div>
        <Line className={`${PRINT_SERIF} text-mm-[6.2] leading-[1.2] italic`}>
          {longDate(basics.date, language)}
        </Line>
      </FitWords>
    </>
  );
}
