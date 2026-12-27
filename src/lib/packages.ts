import type { Package, PackageId } from "@/types/dashboard";

/** Prices and what each package unlocks, lowest first, straight from the project spec. */
export const PACKAGES: Record<PackageId, Package> = {
  free: { price: 0, seating: false },
  standard: { price: 100, seating: true },
  signature: { price: 200, seating: true },
};

/** The packages, cheapest first. */
export const PACKAGE_IDS = Object.keys(PACKAGES) as PackageId[];

/** Every package above `id`, cheapest first: none from the top. */
export function higherPackages(id: PackageId): PackageId[] {
  return PACKAGE_IDS.slice(PACKAGE_IDS.indexOf(id) + 1);
}

/** What moving up from `from` to `to` costs: the difference between their prices. */
export function upgradePrice(from: PackageId, to: PackageId): number {
  return PACKAGES[to].price - PACKAGES[from].price;
}

/** Whether a package bought as `have` may use a template that needs `need`: its own, and every cheaper one. */
export function packageCovers(have: PackageId, need: PackageId): boolean {
  return PACKAGES[have].price >= PACKAGES[need].price;
}
