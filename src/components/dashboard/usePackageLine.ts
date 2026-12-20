import { useTranslations } from "next-intl";
import { PACKAGES } from "@/lib/packages";
import type { PackageId } from "@/types/dashboard";

/**
 * A package as a line: its name and what was paid ("Standard — 100 RON ·
 * paid"); a free one has no price to show, its name alone.
 */
export function usePackageLine(): (id: PackageId) => string {
  const tEditor = useTranslations("EventEditor");
  const tPackages = useTranslations("Packages");
  return (id) => {
    const name = tPackages(`${id}.name`);
    const amount = PACKAGES[id].price;
    return amount === 0
      ? name
      : tEditor("packagePaid", { name, price: tPackages("price", { amount }) });
  };
}
