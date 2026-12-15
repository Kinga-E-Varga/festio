/** The cart's plain logic: which drafts are in it and what each costs. */
import { detailsComplete } from "@/lib/draft";
import { PACKAGES } from "@/lib/packages";
import type { PackageId } from "@/types/dashboard";
import type { Draft } from "@/types/draft";

/** One event in the cart, as its price needs it. */
export interface CartItem {
  id: string;
  /** The package its template needs. */
  templatePackage: PackageId;
  /** When its details were done, milliseconds: the first one in is the Free one. */
  readyAt: number;
  /** Made already at a checkout that stopped half way: it took the free event. */
  made: boolean;
}

/** In the cart: an invitation made from a template and every detail done. */
export function draftReady(draft: Draft): boolean {
  return (
    draft.templateId !== null &&
    draft.card !== null &&
    detailsComplete(draft.details)
  );
}

/**
 * What each event in the cart is bought as. Only one Free event a checkout
 * (there is one a year): the earliest on a free template, while the year's
 * is unused (`freeAvailable`), or the one already made with it. Every other
 * event on a free template is Standard; paid templates keep their package.
 */
export function cartPackages(
  items: readonly CartItem[],
  freeAvailable: boolean,
): Record<string, PackageId> {
  const packages: Record<string, PackageId> = {};
  let slotTaken = !freeAvailable;
  for (const each of items) {
    if (each.templatePackage !== "free") {
      packages[each.id] = each.templatePackage;
    } else if (each.made) {
      packages[each.id] = "free";
      slotTaken = true;
    }
  }
  const waiting = items
    .filter((each) => each.templatePackage === "free" && !each.made)
    .sort((a, b) => a.readyAt - b.readyAt);
  for (const each of waiting) {
    packages[each.id] = slotTaken ? "standard" : "free";
    slotTaken = true;
  }
  return packages;
}

/** The checkout's total, in RON. */
export function cartTotal(packages: readonly PackageId[]): number {
  return packages.reduce((sum, id) => sum + PACKAGES[id].price, 0);
}
