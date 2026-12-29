import { expect, test } from "vitest";
import { paperSize } from "@/lib/paper-size";

/* A printable's PDF pages in mm, 3 mm of bleed on every side (`PRINT_BLEED_MM`). */

test("a flat card is A6, its front and back", () => {
  expect(paperSize("flat")).toEqual({ width: 111, height: 154, pages: 2 });
});

test("a folded card is an A5 sheet, its two sides", () => {
  expect(paperSize("folded")).toEqual({ width: 216, height: 154, pages: 2 });
});

test("a Signature card is one strip of four A6 pages", () => {
  expect(paperSize("strip")).toEqual({ width: 154, height: 426, pages: 1 });
});
