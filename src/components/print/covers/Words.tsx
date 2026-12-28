import type { ReactNode } from "react";
import { isOn } from "@/modular/content";
import { Mark } from "@/modular/Mark";
import { coverWords } from "@/modular/sections/cover/card";
import type { SectionValues } from "@/types/modular";
import { PRINT_AMPERSAND } from "./styles";

interface CoverLines {
  eyebrow: string;
  /** The names, or the plain first line with Use names off; empty for none. */
  names: ReactNode[];
  /** The line under them. */
  second: string;
  /** Use names is on. */
  named: boolean;
}

/** The host's words on a cover, the names' middle part in `middle` (a colour). */
export function coverLines(values: SectionValues, middle = ""): CoverLines {
  const { eyebrow, names, first, second } = coverWords(
    values,
    `${PRINT_AMPERSAND} ${middle}`,
  );
  return {
    eyebrow: eyebrow.trim(),
    names: first.trim() ? [first.trim()] : names,
    second: second.trim(),
    named: isOn(values, "names"),
  };
}

/** The names: `stacked`, the first on its own line and the mark with the second. */
export function Names({
  parts,
  stacked = false,
  className,
}: {
  parts: ReactNode[];
  stacked?: boolean;
  className: string;
}) {
  if (parts.length === 0) return null;
  return (
    <p data-line className={className}>
      {stacked && parts.length > 1 ? (
        <>
          <span className="block">{parts[0]}</span>
          <Mark parts={parts.slice(1)} />
        </>
      ) : (
        <Mark parts={parts} />
      )}
    </p>
  );
}

/** One of the cover's lines, nothing when the host left it empty. */
export function Line({
  children,
  className,
}: {
  children: string;
  className: string;
}) {
  return children ? (
    <p data-line className={className}>
      {children}
    </p>
  ) : null;
}
