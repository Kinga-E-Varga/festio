import { expect, test, vi } from "vitest";

/* The font pairs load their faces through `next/font`, which only runs in Next. */
vi.mock("@/lib/fonts", () => ({
  fonts: new Proxy({}, { get: () => ({ variable: "", style: {} }) }),
}));

import { PRINT_COVERS } from "@/components/print/covers";
import { paperVars } from "@/components/print/paper";
import { loadLibrary } from "@/modular";
import { section as cover } from "@/modular/sections/cover";

/*
 * The Signature printable's covers: one per online cover style, each naming
 * the paper the whole card is printed on.
 */

const library = loadLibrary();
const paletteOf = (id: string) =>
  library.palettes.find((palette) => palette.id === id)!;
const pair = library.fontPairs[0];
const paper = (
  id: string,
  tinted: boolean,
  ground: Parameters<typeof paperVars>[3],
) =>
  (paperVars(paletteOf(id), pair, tinted, ground) as Record<string, string>)[
    "--paper"
  ];

test("every cover style has its print cover", () => {
  expect(Object.keys(PRINT_COVERS).sort()).toEqual(
    cover.variants.map(({ id }) => id).sort(),
  );
});

test("each cover names the card's paper", () => {
  const papers = Object.fromEntries(
    Object.entries(PRINT_COVERS).map(([id, { paper }]) => [id, paper]),
  );
  expect(papers).toEqual({
    "10": "surface", // Date block: its own ground
    "11": "surface", // Full centred: the invitation's
    "3": "accent", // Champagne: its ground
    "4": "accent", // Birthday cake: the floor
    "5": "surface-alt", // Wildflower: its card
    "6": "card", // Stamp: inside the border
    "7": "card", // Playbill: inside the border
    "8": "border", // Ticket: its border
  });
});

test("uncoloured paper is white, whatever the cover", () => {
  for (const { paper: ground } of Object.values(PRINT_COVERS)) {
    expect(paper("linen", false, ground)).toBe("#ffffff");
    expect(paper("noir", false, ground)).toBe("#ffffff");
  }
});

test("a card's paper is the second surface, on a dark palette the light ink", () => {
  expect(paper("linen", true, "card")).toBe("var(--m-surface-alt)");
  expect(paper("noir", true, "card")).toBe("var(--m-ink)");
  expect(paper("noir", true, "surface-alt")).toBe("var(--m-surface-alt)");
});
