import { useTranslations } from "next-intl";
import {
  ActionBody,
  ActionRow,
  SettingsCard,
} from "@/components/dashboard/event-editor/SettingsCard";
import { BTN_GHOST_LIGHT } from "@/components/dashboard/styles";
import { isPast } from "@/lib/event";
import { higherPackages, upgradePrice } from "@/lib/packages";
import { usePackageLine } from "@/components/dashboard/usePackageLine";
import type { DashboardEvent, PackageId } from "@/types/dashboard";

/**
 * The event's package: the one it has, with what it paid and what it
 * gives, then the way up: every package above it under one Upgrade, each
 * with what the upgrade costs (the difference) and its button. A Signature event has nowhere to go, a past one
 * nothing left to upgrade and a frozen one waits for its reopen, so they
 * show their package alone. No payments yet, so the button does nothing.
 */
export function PackageSection({ event }: { event: DashboardEvent }) {
  const t = useTranslations("EventEditor");
  const tPackages = useTranslations("Packages");
  const packageLine = usePackageLine();
  const higher =
    isPast(event) || event.frozen ? [] : higherPackages(event.package);

  /* One package to go up to: its tag and the difference, its upsell, its button. */
  const upgrade = (next: PackageId) => ({
    value: `${tPackages("tag", { name: tPackages(`${next}.name`) })} · ${tPackages(
      "price",
      { amount: upgradePrice(event.package, next) },
    )}`,
    children: tPackages(`${next}.upsell`),
    action: (
      <button type="button" className={BTN_GHOST_LIGHT}>
        {t("raiseButton", { name: tPackages(`${next}.name`) })}
      </button>
    ),
  });

  return (
    <SettingsCard id="package" title={t("package")}>
      <ActionRow title={t("packageCurrent")} value={packageLine(event.package)}>
        {tPackages(`${event.package}.blurb`)}
      </ActionRow>
      {higher.length > 0 ? (
        /* One Upgrade, every package above under it: the package and what the upgrade costs (the difference) in bold, what it adds, then the button. */
        <ActionRow
          title={t("upgrade")}
          {...upgrade(higher[0])}
          below={higher.slice(1).map((next) => (
            <div key={next} className="mt-5">
              <ActionBody {...upgrade(next)} />
            </div>
          ))}
        />
      ) : null}
    </SettingsCard>
  );
}
