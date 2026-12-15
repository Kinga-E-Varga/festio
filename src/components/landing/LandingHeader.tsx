import { Link } from "@/i18n/navigation";
import { LOCKUP } from "@/components/dashboard/styles";
import type { BarData } from "@/components/dashboard/BarActions";
import type { AttentionNotice } from "@/types/dashboard";
import { HeaderIcons } from "./HeaderIcons";
import { LandingNav } from "./LandingNav";
import { TOP_BAR } from "@/components/dashboard/styles";

/*
 * A copy of the dashboard's top bar, so the dashboard can be redone without
 * touching this one. No nav to open here, so the lockup keeps the corner at
 * every width. The icons at its right end are `HeaderIcons`, shared with
 * the template page's bar.
 */

/**
 * `bar` is null when no host is signed in: no bell, and a Sign in icon
 * where the account goes. `notices` are the bell's, the dashboard's alerts.
 */
export function LandingHeader({
  bar,
  notices,
}: {
  bar: BarData | null;
  notices: AttentionNotice[];
}) {
  return (
    <header className="sticky top-0 z-40 bg-primary-900">
      <div className={TOP_BAR}>
        <LandingNav />
        <Link href="/" aria-label="Festio" className="flex items-center">
          <span
            aria-hidden="true"
            className={`h-7 bg-secondary-400 ${LOCKUP}`}
          />
        </Link>
        <div className="ml-auto">
          <HeaderIcons bar={bar} notices={notices} />
        </div>
      </div>
    </header>
  );
}
