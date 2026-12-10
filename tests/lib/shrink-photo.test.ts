import { expect, test } from "vitest";
import { photoSize } from "@/lib/shrink-photo";

test("photoSize: longest side 3200, never enlarged", () => {
  expect(photoSize(4032, 3024)).toEqual({ width: 3200, height: 2400 });
  expect(photoSize(3024, 4032)).toEqual({ width: 2400, height: 3200 });
  expect(photoSize(1200, 800)).toEqual({ width: 1200, height: 800 });
  expect(photoSize(3200, 10)).toEqual({ width: 3200, height: 10 });
  expect(photoSize(6400, 3201)).toEqual({ width: 3200, height: 1601 });
  expect(photoSize(10000, 1)).toEqual({ width: 3200, height: 1 });
});
