import { encode } from "uqr";

/** A QR code ready to draw: `path` holds one square per inked module, `size` how many modules it is wide. */
export interface QrCode {
  size: number;
  path: string;
}

/**
 * An address as a QR code. Correction level M: it still reads with about 15%
 * of it worn or stained, without the smaller squares the higher levels need.
 */
export function qrCode(address: string): QrCode {
  const { size, data } = encode(address, { ecc: "M", border: 0 });
  const path = data
    .flatMap((row, y) =>
      row.map((inked, x) => (inked ? `M${x} ${y}h1v1h-1z` : "")),
    )
    .join("");
  return { size, path };
}
