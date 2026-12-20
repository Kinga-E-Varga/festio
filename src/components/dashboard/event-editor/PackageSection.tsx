import { useTranslations } from "next-intl";
import {
  ActionRow,
  SettingsCard,
} from "@/components/dashboard/event-editor/SettingsCard";
import { BTN_GHOST_LIGHT } from "@/components/dashboard/styles";
import { isPast } from "@/lib/event";
import { nextPackage, upgradePrice } from "@/lib/packages";
import { usePackageLine } from "@/components/dashboard/usePackageLine";
import type { DashboardEvent } from "@/types/dashboard";

/**
 * The event's package: the one it has, with what it paid and what it
 * gives, then the way up: the next package, what the upgrade costs (the
 * difference) and its button. A Custom event has nowhere to go, a past one
 * nothing left to upgrade and a frozen one waits for its reopen, so they
 * show their package alone. No payments yet, so the button does nothing.
 */
export function PackageSection({ event }: { event: DashboardEvent }) {
  const t = useTranslations("EventEditor");
  const tPackages = useTranslations("Packages");
  const packageLine = usePackageLine();
  const next =
    isPast(event) || event.frozen ? undefined : nextPackage(event.package);

  return (
    <SettingsCard id="package" title={t("package")}>
      <ActionRow title={t("packageCurrent")} value={packageLine(event.package)}>
        {tPackages(`${event.package}.blurb`)}
      </ActionRow>
      {next ? (
        /* As a read row: the package at the left, what the upgrade costs (the difference) in bold, what it adds, then the button. */
        <ActionRow
          title={t("upgrade")}
          value={`${tPackages("tag", { name: tPackages(`${next}.name`) })} · ${tPackages(
            "price",
            { amount: upgradePrice(event.package, next) },
          )}`}
          action={
            <button type="button" className={BTN_GHOST_LIGHT}>
              {t("raiseButton", { name: tPackages(`${next}.name`) })}
            </button>
          }
        >
          {tPackages(`${next}.upsell`)}
        </ActionRow>
      ) : null}
    </SettingsCard>
  );
}
