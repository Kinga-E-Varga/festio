import { SERIF } from "@/modular/styles";

/*
 * The print covers' shared text styles. Every number in this folder is in
 * millimetres of the printed page (`.strip-cover` in `globals.css`).
 */

/** The heading face, whole words only: `FitWords` shrinks one too long, never breaks it. */
export const PRINT_SERIF = `${SERIF} text-balance`;

/** The small capitals: the line over the names, the Card covers' date. */
export const PRINT_CAPS =
  "leading-[1.5] font-semibold tracking-[0.14em] text-balance uppercase";

/** The names' middle part, a size smaller. */
export const PRINT_AMPERSAND = "text-[0.8em]";
