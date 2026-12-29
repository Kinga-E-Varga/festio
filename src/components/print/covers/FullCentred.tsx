import { imageSrc, longDate, text } from "@/modular/content";
import { Photo } from "@/modular/Photo";
import { PHOTO_DARK } from "@/modular/styles";
import { FitWords } from "./FitWords";
import type { PrintCoverProps } from "./index";
import { PRINT_SERIF } from "./styles";
import { coverLines, Line, Names } from "./Words";

/** The photo over the whole page, the names and the date in one dark colour at its top. */
export function FullCentred({ values, basics, language }: PrintCoverProps) {
  const photo = imageSrc(text(values, "photo"));
  const { names, second } = coverLines(values);
  const line = `${PRINT_SERIF} text-mm-[10] leading-[1.1] tracking-[-0.02em]`;
  return (
    <>
      <div className="absolute -inset-3 bg-(--m-accent)">
        {photo ? (
          <Photo
            src={photo}
            alt=""
            fill
            sizes="560px"
            className="object-cover"
          />
        ) : null}
      </div>
      <FitWords
        className={`inset-x-8 top-11 h-44 justify-center text-center ${PHOTO_DARK}`}
      >
        <Names parts={names} className={line} />
        <Line className={line}>{second}</Line>
        <Line
          className={`${PRINT_SERIF} mt-4.75 text-mm-[6] leading-[1.2] italic`}
        >
          {longDate(basics.date, language)}
        </Line>
      </FitWords>
    </>
  );
}
