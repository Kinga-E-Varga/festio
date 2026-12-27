import {
  PREVIEW_PAGE_WIDTH,
  PREVIEW_SHAPE,
} from "@/components/dashboard/styles";

/**
 * A gallery card's picture: one fixed size, so every invitation in it is
 * drawn at one fixed scale and nothing is measured. The invitation is laid
 * out as the Overview's picture is (`PREVIEW_PAGE_WIDTH` wide, `PREVIEW_SHAPE`), then
 * shrunk to the card.
 */
export const CARD_WIDTH = 280;
export const PAGE_HEIGHT = PREVIEW_PAGE_WIDTH * PREVIEW_SHAPE;

/** A picture `width` wide as the CSS vars the classes below read: the gallery's, or a smaller one. */
export function cardVars(width: number) {
  return {
    "--card-w": `${width}px`,
    "--card-h": `${width * PREVIEW_SHAPE}px`,
    "--page-w": `${PREVIEW_PAGE_WIDTH}px`,
    "--page-h": `${PAGE_HEIGHT}px`,
    "--card-scale": String(width / PREVIEW_PAGE_WIDTH),
  };
}

/** The gallery card's sizes. */
export const CARD_VARS = cardVars(CARD_WIDTH);

/** The page laid out at its full size, shrunk to the card. */
export const PAGE =
  "h-(--page-h) w-(--page-w) origin-top-left scale-(--card-scale)";

/**
 * The picture's box, a little bigger on hover: the preview (`PREVIEW_BOX`),
 * and on a touch screen the colour strip under it. `isolate` keeps the
 * invitation's own layers under the badge.
 */
export const PICTURE =
  "relative isolate block w-(--card-w) overflow-clip transition-[translate,scale,box-shadow] duration-300 ease-out motion-safe:group-hover:scale-[1.03]";

/** Every picture's frame, a website's cover and a card alike. */
export const FRAMED =
  "rounded-ui border border-neutral-300 bg-neutral-100 group-hover:shadow-menu";

/** The cards in rows, each the same width, the rows centred. */
export const GRID =
  "grid grid-cols-[repeat(auto-fill,var(--card-w))] justify-center gap-x-6 gap-y-8";

/** The price on the picture's corner. */
export const BADGE =
  "absolute top-2.5 right-2.5 z-10 rounded-ui bg-neutral-50/95 px-2 py-0.5 meta-face font-semibold text-neutral-800 shadow-menu";

/** The preview's own area in the picture, the card's full size. */
export const PREVIEW_BOX = "block h-(--card-h)";

/** The template's colours, side by side in one rounded bar (`SWATCH_OVER`, `SWATCH_UNDER`). */
const SWATCH_BAR = "block h-4 rounded-ui bg-(image:--swatches)";

/**
 * Where there is a mouse: over the preview's foot, clear of its edges as the
 * price badge is of its corner (with its shadow), slid up from below on hover.
 */
export const SWATCH_OVER = `${SWATCH_BAR} absolute inset-x-2.5 bottom-2.5 z-10 translate-y-[calc(100%+10px)] shadow-menu transition-[translate] duration-300 ease-out group-hover:translate-y-0 group-focus-visible:translate-y-0 [@media(hover:none)]:hidden`;

/** On a touch screen, which has no hover: always there, under the picture, outside its frame, in from its sides as `SWATCH_OVER` is; on the page's ground, the colour swatches' faint border (`SWATCH`), the colours under it to the edge. */
export const SWATCH_UNDER = `${SWATCH_BAR} mx-2.5 border border-neutral-950/15 bg-origin-border [@media(hover:hover)]:hidden`;

/** A filter control at rest: the dropdowns' buttons, the Filters button, a chip not picked. */
export const FILTER_OFF =
  "border-neutral-300 bg-neutral-50 text-neutral-800 hover:bg-secondary-400/30";

/** A dropdown's button with a choice set. */
export const FILTER_SET = "border-accent-800 bg-accent-150 text-accent-900";

/** A filter's choice: a chip in the phone's panel, `CHIP_ON` picked, else `FILTER_OFF`. */
export const CHIP =
  "inline-flex items-center gap-2 rounded-ui border px-3 py-1.5 field-text transition-colors";
export const CHIP_ON = "border-accent-800 bg-accent-800 text-neutral-50";

/** A colour family's swatch, its colour from the caller's `--swatch`. */
export const SWATCH =
  "size-3.5 shrink-0 rounded-full border border-neutral-950/15 bg-(--swatch)";
