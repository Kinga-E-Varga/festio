import { expect, test } from "vitest";
import { packageCovers, upgradePrice } from "@/lib/packages";

test("an upgrade costs the difference between the two packages", () => {
  expect(upgradePrice("free", "standard")).toBe(100);
  expect(upgradePrice("standard", "custom")).toBe(100);
  expect(upgradePrice("free", "custom")).toBe(200);
});

test("a package covers its own templates and every cheaper one", () => {
  expect(packageCovers("free", "free")).toBe(true);
  expect(packageCovers("free", "standard")).toBe(false);
  expect(packageCovers("standard", "free")).toBe(true);
  expect(packageCovers("standard", "custom")).toBe(false);
  expect(packageCovers("custom", "free")).toBe(true);
  expect(packageCovers("custom", "custom")).toBe(true);
});
