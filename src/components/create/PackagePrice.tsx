"use client";

import { useTranslations } from "next-intl";
import { TAG } from "@/components/dashboard/styles";
import { PACKAGES } from "@/lib/packages";
import type { PackageId } from "@/types/dashboard";

/** A package as a choice: its name and price ("Standard · 100 RON"), Free its name alone. The gallery's Package filter and the editor's Type. */
export function usePackageLabel(): (pack: PackageId) => string {
  const t = useTranslations("Packages");
  return (pack) => {
    const { price } = PACKAGES[pack];
    const name = t(`${pack}.name`);
    return price ? `${name} · ${t("price", { amount: price })}` : name;
  };
}

/** A package's name in its tag ("Signature package"). */
export function PackageTag({ pack }: { pack: PackageId }) {
  const t = useTranslations("Packages");
  return (
    <span className={`${TAG} self-start border-neutral-300 bg-neutral-150`}>
      {t("tag", { name: t(`${pack}.name`) })}
    </span>
  );
}

/** What an event is bought as: its package in a tag, then the price, none when it is free (the tag says so). The cart, Checkout and the invitation step. */
export function PackagePrice({ pack }: { pack: PackageId }) {
  const t = useTranslations("Packages");
  return (
    <span className="flex flex-wrap items-center gap-2 meta-text">
      <PackageTag pack={pack} />
      {PACKAGES[pack].price > 0
        ? t("price", { amount: PACKAGES[pack].price })
        : null}
    </span>
  );
}
