"use client";

import { useCallback, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { FoldChevron, Icon } from "@/components/icons";
import { useDismiss } from "@/components/dashboard/event-nav/useDismiss";
import { useDrawerFocus } from "@/components/dashboard/useDrawerFocus";
import { DrawerClose } from "@/components/dashboard/DrawerClose";
import { NAV_HOVER, NAV_ITEM } from "@/components/dashboard/NavLink";
import {
  LOCKUP,
  MENU_ROW,
  MENU_SURFACE,
  NAV_MARGIN,
  SIDE_ICON,
} from "@/components/dashboard/styles";
import { Link, usePathname } from "@/i18n/navigation";
import { NAV_KINDS, kindHref, type GalleryKind } from "@/lib/gallery";
import { BAR_LINK } from "@/components/dashboard/styles";

/** The nav's pages after Invitations, in order. */
const PAGES = [
  { href: "/pricing", label: "pricing", icon: "tag" },
  { href: "/contact", label: "contact", icon: "chat" },
] as const;

/** Invitations' links: all invitations, then the four most popular event kinds. */
const LINKS: (GalleryKind | undefined)[] = [undefined, ...NAV_KINDS];

/** A wide nav link: gold and thicker on the current page, else light, gold and thicker on hover. */
const barItem = (current: boolean) =>
  `${BAR_LINK} ${current ? "font-medium text-secondary-400" : "text-secondary-100 hover:font-medium hover:text-secondary-400"}`;

/** The Invitations link: gold and thicker too while its list is open. */
const BAR_MENU_OPEN =
  "group-focus-within:text-secondary-400 group-hover:text-secondary-400 group-focus-within:font-medium group-hover:font-medium";

/**
 * A bar link's word, with room kept for its thicker hovered weight: an
 * unseen medium copy under it sets the width, so the links beside it never
 * shift.
 */
function BarWord({ children }: { children: string }) {
  return (
    <span className="grid">
      <span className="col-start-1 row-start-1">{children}</span>
      <span
        aria-hidden="true"
        className="invisible col-start-1 row-start-1 font-medium"
      >
        {children}
      </span>
    </span>
  );
}

/** A side nav row, shaped and marked like the dashboard nav's: the current page gold. */
const sideItem = (current: boolean) =>
  `${NAV_MARGIN} ${NAV_ITEM} ${current ? "nav-current bg-secondary-400" : NAV_HOVER}`;

/** Invitations' own rows, their words under the group's (past the icon and its gap). */
const SIDE_SUB = "pl-[42px]";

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
 * The landing bar's nav. From `nav` up, in the middle of the bar: Invitations
 * and its dropdown, opening on hover. Below it, a menu button at the bar's start opening a side
 * nav that slides out, Invitations a group opening in place.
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
 * From `nav` up: Invitations, Pricing, Contact (the logo goes home). Invitations is a link to the whole gallery, its list opening
 * on hover and while a link in it has keyboard focus. The list hangs from a
 * padded box, so the pointer crosses the gap under the word without closing it.
 */
function WideNav() {
  const t = useTranslations("Nav");
  const label = useLinkLabel();
  const isCurrent = useCurrent();
  const onGallery = isCurrent(kindHref());

  return (
    <nav
      aria-label={t("siteMenu")}
      className="absolute left-1/2 flex -translate-x-1/2 items-center gap-1 xl:gap-6 max-nav:hidden"
    >
      <div className="group relative">
        <Link
          href={kindHref()}
          aria-current={onGallery ? "page" : undefined}
          className={`${barItem(onGallery)} ${BAR_MENU_OPEN} gap-1`}
        >
          <BarWord>{t("invitations")}</BarWord>
          <Icon
            name="chevron"
            className="size-3.5 transition-transform group-focus-within:rotate-180 group-hover:rotate-180"
            strokeWidth={2}
          />
        </Link>
        <div className="invisible absolute top-full left-1/2 -translate-x-1/2 pt-2 opacity-0 transition-[opacity,visibility] duration-150 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
          <ul className={`min-w-52 overflow-hidden py-1 ${MENU_SURFACE}`}>
            {LINKS.map((kind) => (
              <li key={kind ?? "all"}>
                <Link
                  href={kindHref(kind)}
                  /* On the gallery already, the page stays: let go of focus so the list shuts. */
                  onClick={(event) => event.currentTarget.blur()}
                  className={MENU_ROW}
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
          <BarWord>{t(label)}</BarWord>
        </Link>
      ))}
    </nav>
  );
}

/**
 * Below `nav`: the menu button and the side nav it slides out, built like the
 * dashboard's drawer: the logo centred in a row as tall as the top bar, the
 * rows with their icons, a tap on the dimmed page or Escape closing it, the
 * page under it held still.
 */
function PhoneNav() {
  const t = useTranslations("Nav");
  const label = useLinkLabel();
  const isCurrent = useCurrent();
  const [open, setOpen] = useState(false);
  const [group, setGroup] = useState(true);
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

  return (
    <div ref={root} className="nav:hidden" data-scroll-lock={open || undefined}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="landing-side-nav"
        aria-label={t("siteMenu")}
        onClick={() => setOpen((current) => !current)}
        className="grid size-8 place-items-center rounded-full text-secondary-400 transition-colors hover:bg-primary-800"
      >
        <Icon name="menu" className="size-5" strokeWidth={1.75} />
      </button>

      <div
        aria-hidden="true"
        onClick={close}
        className={`fixed inset-0 z-[55] bg-neutral-950/35 transition-opacity duration-200 ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />
      <nav
        ref={panel}
        id="landing-side-nav"
        tabIndex={-1}
        aria-label={t("siteMenu")}
        inert={!open}
        className={`fixed top-0 bottom-0 left-0 z-[60] flex w-side max-w-[88vw] flex-col bg-neutral-125 text-neutral-900 shadow-drawer outline-none transition-[translate,visibility] duration-200 ease-out ${open ? "translate-x-0" : "invisible -translate-x-[calc(100%+40px)]"}`}
      >
        <DrawerClose onClick={close} />
        <Link
          href="/"
          aria-label="Festio"
          onClick={follow}
          className="flex h-topbar shrink-0 items-center justify-center px-[22px]"
        >
          <span
            aria-hidden="true"
            className={`h-[30px] bg-primary-800 ${LOCKUP}`}
          />
        </Link>
        <ul className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto py-3">
          <li>
            <Link
              href="/"
              onClick={follow}
              aria-current={isCurrent("/") ? "page" : undefined}
              className={sideItem(isCurrent("/"))}
            >
              <Icon name="home" {...SIDE_ICON} />
              <span className="truncate">{t("home")}</span>
            </Link>
          </li>
          <li>
            <button
              type="button"
              aria-expanded={group}
              aria-controls="landing-side-invitations"
              onClick={() => setGroup((current) => !current)}
              className={`w-[calc(100%-20px)] ${sideItem(isCurrent(kindHref()))}`}
            >
              <Icon name="templates" {...SIDE_ICON} />
              <span className="truncate">{t("invitations")}</span>
              <FoldChevron open={group} className="ml-auto size-3.5" />
            </button>
            <ul
              id="landing-side-invitations"
              hidden={!group}
              className="mt-1 flex flex-col gap-1"
            >
              {LINKS.map((kind) => (
                <li key={kind ?? "all"}>
                  <Link
                    href={kindHref(kind)}
                    onClick={follow}
                    className={`${NAV_MARGIN} ${NAV_ITEM} ${NAV_HOVER} ${SIDE_SUB}`}
                  >
                    <span className="truncate">{label(kind)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </li>
          {PAGES.map(({ href, label, icon }) => (
            <li key={href}>
              <Link
                href={href}
                onClick={follow}
                aria-current={isCurrent(href) ? "page" : undefined}
                className={sideItem(isCurrent(href))}
              >
                <Icon name={icon} {...SIDE_ICON} />
                <span className="truncate">{t(label)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
