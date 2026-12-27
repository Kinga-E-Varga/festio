import { expect, test } from "vitest";
import { higherPackages, packageCovers, upgradePrice } from "@/lib/packages";

test("an upgrade costs the difference between the two packages", () => {
  expect(upgradePrice("free", "standard")).toBe(100);
  expect(upgradePrice("standard", "signature")).toBe(100);
  expect(upgradePrice("free", "signature")).toBe(200);
});

test("a package covers its own templates and every cheaper one", () => {
  expect(packageCovers("free", "free")).toBe(true);
  expect(packageCovers("free", "standard")).toBe(false);
  expect(packageCovers("standard", "free")).toBe(true);
  expect(packageCovers("standard", "signature")).toBe(false);
  expect(packageCovers("signature", "free")).toBe(true);
  expect(packageCovers("signature", "signature")).toBe(true);
});

test("the packages above one, cheapest first: the way up offers each", () => {
  expect(higherPackages("free")).toEqual(["standard", "signature"]);
  expect(higherPackages("standard")).toEqual(["signature"]);
  expect(higherPackages("signature")).toEqual([]);
});
