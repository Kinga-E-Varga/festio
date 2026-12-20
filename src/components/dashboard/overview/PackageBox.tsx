import { useTranslations } from "next-intl";
import { BoxHead } from "@/components/dashboard/BoxHead";
import { LINK_TEXT, PAGE_BOX } from "@/components/dashboard/styles";
import { Link } from "@/i18n/navigation";
import { eventPath, eventStatus } from "@/lib/event";
import { nextPackage } from "@/lib/packages";
import { usePackageLine } from "@/components/dashboard/usePackageLine";
import type { DashboardEvent } from "@/types/dashboard";

/**
 * The event's package: what was bought and what it includes, and the way up
 * to Event settings' card. A saved event is always paid for. A past or
 * frozen event shows the package alone.
 */
export function PackageBox({ event }: { event: DashboardEvent }) {
  const tEditor = useTranslations("EventEditor");
  const tEvent = useTranslations("Event");
  const tPackages = useTranslations("Packages");
  const status = eventStatus(event);
  const upgradable = status !== "past" && status !== "frozen";
  const packageLine = usePackageLine();
  const next = upgradable ? nextPackage(event.package) : undefined;

  return (
    <section className={`@container ${PAGE_BOX}`}>
      <BoxHead title={tEditor("package")} />
      <div className="meta-text leading-[1.5]">
        <p>
          <span className="strong-text">{packageLine(event.package)}</span>
          {next ? (
            <>
              {" · "}
              <Link
                href={`${eventPath(event.id, "details")}#package`}
                className={LINK_TEXT}
              >
                {tEvent("upgrade")}
              </Link>
            </>
          ) : null}
        </p>
        <p className="mt-1 hint-text">{tPackages(`${event.package}.blurb`)}</p>
      </div>
    </section>
  );
}
