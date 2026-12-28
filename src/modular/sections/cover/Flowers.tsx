/* Wildflower's drawn parts, shared by the online cover and its print. */

/*
 * The host's engraved flower corner, a file of its own (large, so it stays
 * out of the page's code), painted in the secondary through a mask, over its
 * filled-in shape in the surface colour (`wildflower-fill.svg`, the host's
 * fill layer: each flower and leaf solid), so the card doesn't
 * show through the petals. On a dark palette (`dark-palette`) the drawing in
 * the surface colour over a fill in the secondary, its outline much thinner
 * (`wildflower-fill-dark.svg`: a stroke of 0.75, not 2). Each file has 5 units
 * of room round the drawing's 251.95 × 212.19, so the fill's stroke isn't
 * cut, and both layers reach as far past the box (5 / 251.95, 5 / 212.19):
 * one box for both, so the browser rounds them to the same pixel. The box
 * keeps the drawing's proportions; its width and place are the caller's.
 */
export const FLOWER_CORNER =
  "absolute aspect-[251.95/212.19] before:absolute before:-inset-x-[1.9845%] before:-inset-y-[2.3563%] before:bg-(--m-surface) dark-palette:before:bg-(--m-secondary) before:mask-[url(/modular/cover/wildflower-fill.svg)] dark-palette:before:mask-[url(/modular/cover/wildflower-fill-dark.svg)] before:mask-contain before:mask-center before:mask-no-repeat after:absolute after:-inset-x-[1.9845%] after:-inset-y-[2.3563%] after:bg-(--m-secondary) dark-palette:after:bg-(--m-surface) after:mask-[url(/modular/cover/wildflower.svg)] after:mask-contain after:mask-center after:mask-no-repeat";

/** The divider's three diamonds, the middle one larger. */
export function Diamonds({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 36 10"
      className={className}
      fill="currentColor"
      aria-hidden
    >
      <path d="M4 2.4 6.6 5 4 7.6 1.4 5Z" />
      <path d="M18 1 22 5 18 9 14 5Z" />
      <path d="M32 2.4 34.6 5 32 7.6 29.4 5Z" />
    </svg>
  );
}
