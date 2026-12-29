import { expect, test } from "vitest";
import { tileStarts } from "@/components/paper/plainTiles";

test("a centred pattern's tiles cover the whole side, one in the middle", () => {
  expect(tileStarts(1056, 550)).toEqual([-297, 253, 803]);
});

test("a side that fits its tiles exactly gets no spare ones", () => {
  expect(tileStarts(300, 100)).toEqual([0, 100, 200]);
  expect(tileStarts(80, 100)).toEqual([-10]);
});
