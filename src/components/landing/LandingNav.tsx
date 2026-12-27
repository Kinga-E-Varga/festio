"use client";

import { useCallback, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { FoldChevron, Icon } from "@/components/icons";
import { useDismiss } from "@/components/dashboard/event-nav/useDismiss";
import { useDrawerFocus } from "@/components/dashboard/useDrawerFocus";
import { Link, usePathname } from "@/i18n/navigation";
import { NAV_KINDS, kindHref, type GalleryKind } from "@/lib/gallery";
import {
  BAR_CAPS,
  BAR_DROP,
  BAR_DROP_ROW,
  PHONE_NAV,
  PHONE_NAV_KIND,
  PHONE_NAV_PAGE,
} from "./styles";

/** The nav's pages after Invitations, in order. */
const PAGES = [
  { href: "/pricing", label: "pricing" },
  { href: "/contact", label: "contact" },
] as const;

/** Invitations' links: all invitations, then the four most popular event kinds. */
const LINKS: (GalleryKind | undefined)[] = [undefined, ...NAV_KINDS];

/** A wide nav link: gold, like Sign in; on hover and on the current page the pages' ground (`neutral-125`). */
const barItem = (current: boolean) =>
  `${BAR_CAPS} ${current ? "text-neutral-125" : "text-secondary-400 hover:text-neutral-125"}`;

/** The Invitations link: cream too while its list is open. */
const BAR_MENU_OPEN =
  "group-focus-within:text-neutral-125 group-hover:text-neutral-125";

/** Whether `href` is the page shown: the gallery counts for its template pages too. */
function useCurrent() {
  const pathname = usePathname();
  return (href: string) =>
    pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
}

/** A link's words: "All invitations" or the event kind's name. */
function useLinkLabel() {
  const t = useTranslations("Nav");
  const tOccasions = useTranslations("Occasions");
  return (kind: GalleryKind | undefined) =>
    kind ? tOccasions(kind) : t("allInvitations");
}

/**
 * The landing bar's nav. From `nav` up, at the bar's left: Invitations
 * and its dropdown, opening on hover. Below it, a menu button at the bar's start opening a side
 * nav that slides out from the left, Invitations a group, shut at first.
 */
export function LandingNav() {
  return (
    <>
      <WideNav />
      <PhoneNav />
    </>
  );
}

/**
 * From `nav` up: Invitations, Pricing, Contact (the logo goes home), at the
 * bar's left, the logo being in its middle. Invitations is a link to the whole gallery, its list opening
 * on hover and while a link in it has keyboard focus. The list hangs from a
 * padded box, so the pointer crosses the gap under the word without closing it;
 * the padding is `--spacing-menu-drop`: the list starts that far under the word, as the cart's box under its icon.
 */
function WideNav() {
  const t = useTranslations("Nav");
  const label = useLinkLabel();
  const isCurrent = useCurrent();
  const onGallery = isCurrent(kindHref());

  return (
    <nav
      aria-label={t("siteMenu")}
      className="-ml-3 flex items-center max-nav:hidden"
    >
      <div className="group relative">
        <Link
          href={kindHref()}
          aria-current={onGallery ? "page" : undefined}
          className={`${barItem(onGallery)} ${BAR_MENU_OPEN}`}
        >
          {t("invitations")}
        </Link>
        <div className="invisible absolute top-full -left-2 pt-(--spacing-menu-drop) opacity-0 transition-[opacity,visibility] duration-150 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
          <ul className={BAR_DROP}>
            {LINKS.map((kind) => (
              <li key={kind ?? "all"}>
                <Link
                  href={kindHref(kind)}
                  /* On the gallery already, the page stays: let go of focus so the list shuts. */
                  onClick={(event) => event.currentTarget.blur()}
                  className={BAR_DROP_ROW}
                >
                  {label(kind)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {PAGES.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={isCurrent(href) ? "page" : undefined}
          className={barItem(isCurrent(href))}
        >
          {t(label)}
        </Link>
      ))}
    </nav>
  );
}

/**
 * Below `nav`: the menu button at the bar's start, an X while open, and the
 * menu sliding out from the screen's left edge, a gap under the bar, as wide
 * as its words need (`PHONE_NAV`). The pages in the serif, Invitations a
 * group, shut at first, its links the account menu's rows, along a faint gold line. A tap outside or Escape closes it.
 */
function PhoneNav() {
  const t = useTranslations("Nav");
  const label = useLinkLabel();
  const isCurrent = useCurrent();
  const [open, setOpen] = useState(false);
  const [group, setGroup] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, root, close);
  const leftByLink = useDrawerFocus(open, panel);
  /* A link's press: the new page takes the focus, not the menu button. */
  const follow = () => {
    leftByLink();
    close();
  };
  const page = (href: string, words: string) => (
    <Link
      href={href}
      onClick={follow}
      aria-current={isCurrent(href) ? "page" : undefined}
      className={PHONE_NAV_PAGE}
    >
      {words}
    </Link>
  );

  return (
    <div ref={root} className="nav:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="landing-side-nav"
        aria-label={t("siteMenu")}
        onClick={() => setOpen((current) => !current)}
        className="grid size-8 place-items-center rounded-full text-secondary-400 transition-colors hover:text-neutral-125 aria-expanded:text-neutral-125"
      >
        <Icon
          name={open ? "close" : "menu"}
          className="size-5"
          strokeWidth={1.75}
        />
      </button>

      <nav
        ref={panel}
        id="landing-side-nav"
        tabIndex={-1}
        aria-label={t("siteMenu")}
        inert={!open}
        className={`${PHONE_NAV} ${open ? "visible translate-x-0" : "invisible -translate-x-full"}`}
      >
        <ul className="flex flex-col gap-3">
          <li>{page("/", t("home"))}</li>
          <li>
            <button
              type="button"
              aria-expanded={group}
              aria-controls="landing-side-invitations"
              onClick={() => setGroup((current) => !current)}
              data-current={isCurrent(kindHref()) || undefined}
              className={`w-full cursor-pointer text-left ${PHONE_NAV_PAGE}`}
            >
              {t("invitations")}
              <FoldChevron
                open={group}
                className="ml-2 inline size-3.5 align-middle"
              />
            </button>
            <ul
              id="landing-side-invitations"
              hidden={!group}
              className="mt-1 mb-2 ml-0.5 flex flex-col gap-1 border-l border-secondary-400/25 py-1 pl-2"
            >
              {LINKS.map((kind) => (
                <li key={kind ?? "all"}>
                  <Link
                    href={kindHref(kind)}
                    onClick={follow}
                    className={PHONE_NAV_KIND}
                  >
                    {label(kind)}
                  </Link>
                </li>
              ))}
            </ul>
          </li>
          {PAGES.map(({ href, label }) => (
            <li key={href}>{page(href, t(label))}</li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
