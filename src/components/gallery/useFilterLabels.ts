import { useTranslations } from "next-intl";
import type { FilterKey } from "@/lib/gallery";
import { PACKAGES } from "@/lib/packages";
import type { PackageId } from "@/types/dashboard";

/**
 * The words for the gallery's filters and their options, in the host's
 * language: a filter's name (`name`), an option's (`option`). Event kinds
 * are the app's `Occasions`, prices the packages' own wording.
 */
export function useFilterLabels() {
  const t = useTranslations("Gallery");
  const tOccasions = useTranslations("Occasions");
  const tPackages = useTranslations("Packages");

  return {
    name: (key: FilterKey) => t(`filter.${key}`),
    option: (key: FilterKey, value: string): string => {
      switch (key) {
        case "kind":
          return tOccasions(value as Parameters<typeof tOccasions>[0]);
        case "price":
          return tPackages("price", {
            amount: PACKAGES[value as PackageId].price,
          });
        case "type":
          return t(`types.${value as "simple" | "modular"}`);
        case "color":
          return t(`colors.${value as "white"}`);
        case "style":
          return t(`styles.${value as "elegant"}`);
      }
    },
  };
}
