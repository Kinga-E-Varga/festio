import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Icon } from "@/components/icons";
import type { BarData } from "@/components/dashboard/BarActions";
import { AccountList } from "@/components/dashboard/AccountList";
import { AlertsList } from "@/components/dashboard/AlertsList";
import { CartCount } from "@/components/dashboard/CartCount";
import { CartList } from "@/components/dashboard/CartList";
import type { AttentionNotice } from "@/types/dashboard";
import { HeaderPopover } from "./HeaderPopover";
import {
  BAR_CIRCLE,
  BAR_ICON_BUTTON,
  BAR_LINK,
} from "@/components/dashboard/styles";

/** 32px circles around 20px icons: the strip's 22 in 36, a step down, the same line. In the gold of the logo, Dashboard and the account circle. */
const ICON = { className: "size-5", strokeWidth: 1.75 };

/** The account's filled gold circle; signed out, the Sign in icon's in its place. */
const GOLD_CIRCLE = `${BAR_CIRCLE} cursor-pointer bg-secondary-400 text-neutral-950 hover:bg-secondary-300`;

/**
 * Signed in, beside the account circle: a plain link in the bar, like
 * Invitations, so the circle stays the one mark that stands out. Gone below
 * `lg`, where the bar gets crowded; the account menu still has Dashboard.
 */
const DASHBOARD = `${BAR_LINK} font-medium rounded-full text-secondary-400 max-lg:hidden hover:bg-primary-800`;

/**
 * The bell's count bubble: just inside the circle's corner, over the
 * bell's top right, a size down from the dashboard strip's. A pixel
 * less on the left: Work Sans's digits sit right of their own middle.
 */
const BADGE =
  "absolute top-0.5 right-0.5 grid h-3.5 min-w-3.5 place-items-center rounded-full pr-[3px] pl-[2px] text-[10px] leading-none font-bold text-primary-900";

/**
 * The dark bar's right end: bell, cart, Dashboard and account, each but
 * Dashboard opening what the dashboard's side panel shows for it in a box
 * under the icon (`HeaderPopover`). `bar` is null when no host is signed
 * in: no bell, and a Sign in icon where the account goes.
 */
export function HeaderIcons({
  bar,
  notices,
}: {
  bar: BarData | null;
  notices: AttentionNotice[];
}) {
  const t = useTranslations("TopBar");
  const tNav = useTranslations("Nav");

  return (
    /*
     * Evenly apart, counted between their 32px circles: the bell's and the
     * cart's hover circles, the account's fill.
     */
    <div className="flex items-center gap-3">
      {bar ? (
        <HeaderPopover
          id="landing-alerts"
          label={t("alertsCount", { count: bar.alerts })}
          title={t("alerts")}
          buttonClassName={BAR_ICON_BUTTON}
          button={
            <>
              <Icon name="bell" {...ICON} />
              {bar.alerts ? (
                <span aria-hidden="true" className={`${BADGE} bg-warning-400`}>
                  {bar.alerts}
                </span>
              ) : null}
            </>
          }
        >
          <AlertsList notices={notices} />
        </HeaderPopover>
      ) : null}

      <HeaderPopover
        id="landing-cart"
        label={t("cart")}
        title={t("cart")}
        buttonClassName={BAR_ICON_BUTTON}
        button={
          <>
            <Icon name="cart" {...ICON} />
            <CartCount className={`${BADGE} bg-warning-400`} />
          </>
        }
      >
        <CartList />
      </HeaderPopover>

      {bar ? (
        <Link href="/dashboard" className={DASHBOARD}>
          {tNav("dashboard")}
        </Link>
      ) : null}

      {bar ? (
        <HeaderPopover
          id="landing-account"
          label={t("account")}
          title={t("account")}
          buttonClassName={`${GOLD_CIRCLE} text-xs font-semibold tracking-[0.06em] aria-expanded:bg-secondary-300`}
          button={bar.initials}
        >
          <AccountList dashboard />
        </HeaderPopover>
      ) : (
        /* Signed out, in the account circle's place and fill: a person, named by its tip. */
        <Link
          href="/sign-in"
          aria-label={t("signIn")}
          title={t("signIn")}
          className={GOLD_CIRCLE}
        >
          <Icon name="user" {...ICON} />
        </Link>
      )}
    </div>
  );
}
