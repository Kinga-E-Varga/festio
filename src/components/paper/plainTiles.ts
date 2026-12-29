/** A background that is one SVG file. */
const SVG_FILE = /^url\("?([^")]+\.svg)"?\)$/;

/** Where a centred pattern's tiles start along one side, from the first that shows to the last. */
export function tileStarts(side: number, tile: number): number[] {
  const middle = (side - tile) / 2;
  const first = middle - Math.ceil(middle / tile) * tile;
  const count = Math.ceil((side - first) / tile);
  return Array.from({ length: count }, (_, index) => first + index * tile);
}

/**
 * Lays every repeated, centred SVG background out tile by tile, in the same
 * places. In a PDF a repeated one becomes a coarse picture; one drawn once
 * stays shapes.
 */
export async function plainTiles(root: HTMLElement): Promise<void> {
  await Promise.all([...root.querySelectorAll<HTMLElement>("*")].map(layOut));
}

async function layOut(element: HTMLElement): Promise<void> {
  const style = getComputedStyle(element);
  const file = SVG_FILE.exec(style.backgroundImage)?.[1];
  const width = parseFloat(style.backgroundSize);
  const centred = style.backgroundPosition === "50% 50%";
  if (!file || !width || !centred || style.backgroundRepeat !== "repeat")
    return;

  const image = new Image();
  image.src = file;
  await image.decode();
  const height = (width * image.naturalHeight) / image.naturalWidth;
  const places = tileStarts(element.clientHeight, height).flatMap((top) =>
    tileStarts(element.clientWidth, width).map((left) => `${left}px ${top}px`),
  );
  element.style.backgroundImage = places
    .map(() => style.backgroundImage)
    .join();
  element.style.backgroundPosition = places.join();
  element.style.backgroundSize = `${width}px ${height}px`;
  element.style.backgroundRepeat = "no-repeat";
}
