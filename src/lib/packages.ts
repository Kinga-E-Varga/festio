import type { Package, PackageId } from "@/types/dashboard";

/** Prices and what each package unlocks, lowest first, straight from the project spec. */
export const PACKAGES: Record<PackageId, Package> = {
  free: { price: 0, seating: false },
  standard: { price: 100, seating: true },
  custom: { price: 200, seating: true },
};

const ORDER = Object.keys(PACKAGES) as PackageId[];

/** The package one step up, or none from the top. */
export function nextPackage(id: PackageId): PackageId | undefined {
  return ORDER[ORDER.indexOf(id) + 1];
}

/** What moving up from `from` to `to` costs: the difference between their prices. */
export function upgradePrice(from: PackageId, to: PackageId): number {
  return PACKAGES[to].price - PACKAGES[from].price;
}

/** Whether a package bought as `have` may use a template that needs `need`: its own, and every cheaper one. */
export function packageCovers(have: PackageId, need: PackageId): boolean {
  return PACKAGES[have].price >= PACKAGES[need].price;
}

/** The package a Website (a modular template) needs. */
export const WEBSITE_PACKAGE: PackageId = "custom";
