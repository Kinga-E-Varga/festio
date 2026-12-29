import { PRINT_BLEED_MM } from "@/lib/config";
import type { PrintShape } from "@/types/print";

/** How a printable comes out: a simple card, flat or folded, or a Signature strip. */
export type PaperKind = PrintShape | "strip";

/** A simple card once cut (A6), in mm. */
export const CARD_MM = { width: 105, height: 148 };

/**
 * Each kind's sheet once cut, in mm, and its printed sides: a flat card is
 * A6; a folded one an A5 sheet, folded to A6; a strip four A6 pages on their
 * side, one under the other, printed on one side.
 */
const SHEETS: Record<
  PaperKind,
  { width: number; height: number; pages: number }
> = {
  flat: { ...CARD_MM, pages: 2 },
  folded: { width: 210, height: 148, pages: 2 },
  strip: { width: 148, height: 420, pages: 1 },
};

/** A printable's PDF: its pages' size in mm, the bleed on every side included, and how many. */
export function paperSize(kind: PaperKind) {
  const { width, height, pages } = SHEETS[kind];
  return {
    width: width + 2 * PRINT_BLEED_MM,
    height: height + 2 * PRINT_BLEED_MM,
    pages,
  };
}
