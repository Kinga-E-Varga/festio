"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { eventPath } from "@/lib/event";
import { higherPackages, upgradePrice } from "@/lib/packages";
import type { InvitationSaving } from "@/types/dashboard";
import { DESIGN_BAND_BUTTON, MARK_SLOT } from "./styles";

/**
 * In a made event's Type, rolled out after its packages: every package
 * above its own (a Free event: Standard and Signature; a Standard one:
 * Signature), a band each, "Upgrade to …" at the left and the upgrade's
 * price (the difference) at the right, to the package card in Event settings.
 */
export function PackageUpgrades({ saving }: { saving: InvitationSaving }) {
  const t = useTranslations("DesignTab");
  const tPackages = useTranslations("Packages");

  return higherPackages(saving.package).map((tier) => (
    <Link
      key={tier}
      href={`${eventPath(saving.eventId, "details")}#package`}
      className={DESIGN_BAND_BUTTON}
    >
      {/* The tick's place, as the packages' bands keep it: the words in line. */}
      <span className={`${MARK_SLOT} h-[22px]`} />
      <span className="min-w-0 flex-1">
        {t("upgradeTo", { name: tPackages(`${tier}.name`) })}
      </span>
      <span className="shrink-0 pr-3">
        {tPackages("price", {
          amount: upgradePrice(saving.package, tier),
        })}
      </span>
    </Link>
  ));
}
