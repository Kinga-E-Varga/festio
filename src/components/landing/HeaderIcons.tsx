import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Icon } from "@/components/icons";
import type { BarData } from "@/components/dashboard/BarActions";
import { AccountList } from "@/components/dashboard/AccountList";
import { CartCount } from "@/components/dashboard/CartCount";
import { CartList } from "@/components/dashboard/CartList";
import { HeaderPopover } from "./HeaderPopover";
import { BAR_CIRCLE, BAR_ICON_BUTTON } from "@/components/dashboard/styles";
import { BAR_CAPS } from "./styles";

/**
 * A 20px icon in its 32px circle (22px in 36 on the widest bar); the cart's
 * dot sits on its corner (`DOT`). In the gold of the logo, Dashboard and the account circle.
 */
const ICON = { className: "size-5 wide:size-[22px]", strokeWidth: 1.5 };

/**
 * The account's filled gold circle; cream on hover and while open, as the bar's words.
 * In the home page's clear bar an outline instead, a 1.5px border and initials in the gold, both cream on hover.
 */
const GOLD_CIRCLE = `${BAR_CIRCLE} wide:size-9 cursor-pointer bg-secondary-400 text-neutral-950 hover:bg-neutral-125 aria-expanded:bg-neutral-125 bar-clear:bg-transparent bar-clear:text-secondary-400 bar-clear:border-[1.5px] bar-clear:border-current bar-clear:hover:text-neutral-125 bar-clear:aria-expanded:text-neutral-125`;

/** A word in the bar, in the gold: Dashboard, and Sign in when signed out. */
const BAR_WORD = `${BAR_CAPS} text-secondary-400 hover:text-neutral-125`;

/**
 * Signed in, beside the account circle: a plain link in the bar, like
 * Invitations, so the circle stays the one mark that stands out. Gone below
 * `lg`, where the bar gets crowded; the account menu still has Dashboard.
 */
const DASHBOARD = `${BAR_WORD} max-lg:hidden`;

/** The cart's mark: a dot without the number, 8px, in the circle's corner, about 2px clear of the icon's top right. */
const DOT = "absolute top-0.5 right-0.5 size-2 rounded-full";

/**
 * The dark bar's right end: cart, Dashboard and account, each but
 * Dashboard opening what the dashboard's side panel shows for it in a box
 * under the icon (`HeaderPopover`). `bar` is null when no host is signed
 * in: the words Sign in where the account goes. A full
 * cart is marked with a dot alone, no number, on every page.
 */
export function HeaderIcons({ bar }: { bar: BarData | null }) {
  const t = useTranslations("TopBar");
  const tNav = useTranslations("Nav");

  return (
    /*
     * Evenly apart, counted between their 32px circles: the cart's hover
     * circle, the account's fill.
     */
    <div className="flex items-center gap-3">
      <HeaderPopover
        id="landing-cart"
        label={t("cart")}
        title={t("cart")}
        buttonClassName={`group ${BAR_ICON_BUTTON} wide:size-9`}
        button={
          <>
            <Icon name="bag" {...ICON} />
            <CartCount
              dot
              className={`${DOT} bg-accent-700 transition-colors group-hover:bg-neutral-125 group-aria-expanded:bg-neutral-125`}
            />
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
          buttonClassName={`${GOLD_CIRCLE} text-xs font-semibold tracking-[0.06em]`}
          button={bar.initials}
        >
          <AccountList dashboard />
        </HeaderPopover>
      ) : (
        /* Signed out, in the account circle's place: the words, at every width. */
        <Link href="/sign-in" className={BAR_WORD}>
          {t("signIn")}
        </Link>
      )}
    </div>
  );
}
