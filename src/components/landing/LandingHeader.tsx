import { Link } from "@/i18n/navigation";
import { LOCKUP } from "@/components/dashboard/styles";
import type { BarData } from "@/components/dashboard/BarActions";
import { HeaderIcons } from "./HeaderIcons";
import { LandingNav } from "./LandingNav";
import { HomeLogo } from "./HomeLogo";
import { TOP_BAR } from "@/components/dashboard/styles";

/*
 * Once a copy of the dashboard's top bar. After Mori: the links at the left
 * in spaced capitals, the logo in the middle (beside the phone's menu button
 * below `md`), the icons at the right (`HeaderIcons`).
 */

/**
 * `bar` is null when no host is signed in: the words Sign in where the
 * account goes. `deep` is the home page's: the logo big under the bar,
 * shrinking into it as the page scrolls (`HomeLogo`); the bar clear, its
 * gold in green, fading to its own colours once the logo has landed
 * (`.home-bar`).
 */
export function LandingHeader({
  bar,
  deep = false,
}: {
  bar: BarData | null;
  deep?: boolean;
}) {
  return (
    <header
      className={`sticky top-0 z-40 ${deep ? "home-bar" : "bg-primary-900"}`}
    >
      <div className={TOP_BAR}>
        <LandingNav />
        {deep ? (
          <HomeLogo />
        ) : (
          /* In the middle, as at home; on phones beside the menu button, clear of Sign in. */
          <Link
            href="/"
            aria-label="Festio"
            className="flex items-center md:absolute md:left-1/2 md:-translate-x-1/2"
          >
            <span
              aria-hidden="true"
              className={`h-6 bg-secondary-400 md:max-wide:h-7 wide:h-8 ${LOCKUP}`}
            />
          </Link>
        )}
        <div className="ml-auto">
          <HeaderIcons bar={bar} />
        </div>
      </div>
    </header>
  );
}
