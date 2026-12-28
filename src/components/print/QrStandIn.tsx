/**
 * A stand-in for the code that will carry the invitation's address. Made up,
 * not encoded — nothing here scans. It is a fixed pattern rather than a
 * generated one so the card looks the same on every render, and it is drawn
 * at the size a real code will be so the face's spacing is already settled
 * when the encoder arrives.
 *
 * `#` is an inked module, `.` bare paper. The three seven-square eyes are
 * part of the pattern rather than drawn over it, which keeps the whole thing
 * one pass.
 */
const QR_ROWS = [
  "#######.#.#.#.#######",
  "#.....#..##...#.....#",
  "#.###.#.#..#..#.###.#",
  "#.###.#...##..#.###.#",
  "#.###.#.#.#...#.###.#",
  "#.....#..#..#.#.....#",
  "#######.#.#.#.#######",
  "........#.##.........",
  "#.#..###..#.##..#.#.#",
  "..##.#.#.##..#.##..#.",
  "#.##..#..#.##.#..##.#",
  ".#..##.##..#..##.#..#",
  "##.#..#.#..##.#.##.#.",
  "........#.##..#.#..##",
  "#######..#..##.#.##.#",
  "#.....#.##.#..#.#..#.",
  "#.###.#..##..##.#.##.",
  "#.###.#.#.#.##..#..#.",
  "#.###.#..#..#.##.##.#",
  "#.....#.##.##..#.#..#",
  "#######..#.#.##..##.#",
];

/**
 * The pattern as one path — a square per inked module — worked out once at
 * load rather than as a few hundred elements on every render.
 */
const QR_PATH = QR_ROWS.map((row, y) =>
  row
    .split("")
    .map((module, x) => (module === "#" ? `M${x} ${y}h1v1h-1z` : ""))
    .join(""),
).join("");

/**
 * The stand-in, in the current text colour; its size from `className`. The
 * viewBox is two modules wider than the code on every side: the quiet margin
 * a reader needs, held by the code itself so nothing around it has to stand
 * in for it.
 */
export function QrStandIn({ className }: { className: string }) {
  return (
    <svg
      viewBox="-2 -2 25 25"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={`${className} shrink-0 fill-current`}
    >
      <path d={QR_PATH} />
    </svg>
  );
}
