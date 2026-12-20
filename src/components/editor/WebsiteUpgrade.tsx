"use client";

import { useTranslations } from "next-intl";
import { LINK_TEXT } from "@/components/dashboard/styles";
import { Link } from "@/i18n/navigation";
import { eventPath } from "@/lib/event";
import { upgradePrice, WEBSITE_PACKAGE } from "@/lib/packages";
import type { InvitationSaving } from "@/types/dashboard";
import { SectionBar } from "./SectionBar";
import { SECTION_CARD } from "./styles";

/**
 * Under a made Card's Type, when its package doesn't cover a Website: the
 * Website, with its upgrade (the difference in price) to the package card
 * in Event settings.
 */
export function WebsiteUpgrade({ saving }: { saving: InvitationSaving }) {
  const t = useTranslations("DesignTab");
  const tGallery = useTranslations("Gallery");
  const tPackages = useTranslations("Packages");

  return (
    <div className={`${SECTION_CARD} mt-2`}>
      <SectionBar
        mark={null}
        name={tGallery("types.modular")}
        arrow={
          <Link
            href={`${eventPath(saving.eventId, "details")}#package`}
            className={`${LINK_TEXT} shrink-0`}
          >
            {t("upgradeFor", {
              price: tPackages("price", {
                amount: upgradePrice(saving.package, WEBSITE_PACKAGE),
              }),
            })}
          </Link>
        }
      />
    </div>
  );
}
