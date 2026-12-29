import type { QrCode } from "@/lib/qr";

/** The clear margin a reader needs round a code, in its own squares: four, by the standard. */
const MARGIN = 4;

/**
 * The code to the invitation, in the current text colour; its size, margin
 * included, from `className`. The margin is part of the drawing, so nothing
 * around it has to keep clear.
 */
export function PrintedQr({
  code: { size, path },
  className,
}: {
  code: QrCode;
  className: string;
}) {
  const across = size + MARGIN * 2;
  return (
    <svg
      viewBox={`${-MARGIN} ${-MARGIN} ${across} ${across}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={`${className} shrink-0 fill-current`}
    >
      <path d={path} />
    </svg>
  );
}
