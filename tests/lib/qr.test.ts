import { expect, test } from "vitest";
import { qrCode } from "@/lib/qr";

/** The squares a path inks, as "x,y". */
function inked(path: string): Set<string> {
  return new Set(
    [...path.matchAll(/M(\d+) (\d+)h1v1h-1z/g)].map(([, x, y]) => `${x},${y}`),
  );
}

/* The QR standard at error correction M: version 3 (29 squares) holds 42
 * bytes, version 4 (33 squares) holds 62. */
test("a code is as large as its address needs", () => {
  /* 31 bytes. */
  expect(qrCode("https://maria-wedding.festio.eu").size).toBe(29);
  /* The longest slug, 32 letters: 50 bytes. */
  expect(qrCode(`https://${"a".repeat(32)}.festio.eu`).size).toBe(33);
});

test("the three eyes sit in their corners, and the fourth has none", () => {
  const { path, size } = qrCode("https://maria-wedding.festio.eu");
  const squares = inked(path);
  /* An eye: a ring of ink 7 wide, a ring of paper, a 3 x 3 block of ink. */
  const eyeAt = (left: number, top: number) => {
    for (let y = 0; y < 7; y++)
      for (let x = 0; x < 7; x++) {
        const fromEdge = Math.min(x, y, 6 - x, 6 - y);
        if (squares.has(`${left + x},${top + y}`) !== (fromEdge !== 1))
          return false;
      }
    return true;
  };
  expect(eyeAt(0, 0)).toBe(true);
  expect(eyeAt(size - 7, 0)).toBe(true);
  expect(eyeAt(0, size - 7)).toBe(true);
  expect(eyeAt(size - 7, size - 7)).toBe(false);
});

test("another address is another code", () => {
  expect(qrCode("https://maria-wedding.festio.eu").path).not.toBe(
    qrCode("https://maria-wedding2.festio.eu").path,
  );
});
