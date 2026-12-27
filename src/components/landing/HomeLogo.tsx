"use client";

import { useEffect } from "react";
import { Link } from "@/i18n/navigation";
import { LOCKUP } from "@/components/dashboard/styles";

/** How far the page scrolls while the logo shrinks from big to the bar's size, in px. */
const SHRINK_RANGE = 120;

/** How far the logo follows the scroll before it snaps into the bar, in px (within `SHRINK_RANGE`). */
const SNAP_AT = 80;

/** On the page while the logo sits in the bar: the bar fades to its own green and gold (`globals.css`). */
const DOCKED = "data-bar-docked";

/**
 * The home page's logo, after Mori: big and centred under the bar at the
 * top of the page, shrinking with the scroll (over `SHRINK_RANGE` px)
 * up to `SNAP_AT`, then snapping into the bar's middle. The scroll sets
 * `--shrink` (0 to 1) on the page, the logo's size and place (`.home-logo`
 * in `globals.css`); once the logo has landed, `DOCKED`, and the clear bar
 * fades to its green and gold (`.home-bar`).
 */
export function HomeLogo() {
  useEffect(() => {
    const root = document.documentElement;
    let frame = 0;
    const follow = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const y = window.scrollY;
        const shrink = y < SNAP_AT ? y / SHRINK_RANGE : 1;
        root.style.setProperty("--shrink", String(shrink));
        root.toggleAttribute(DOCKED, shrink === 1);
      });
    };
    follow();
    window.addEventListener("scroll", follow, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", follow);
      root.style.removeProperty("--shrink");
      root.removeAttribute(DOCKED);
    };
  }, []);

  return (
    <Link href="/" aria-label="Festio" className="home-logo">
      <span
        aria-hidden="true"
        className={`h-full bg-secondary-400 ${LOCKUP}`}
      />
    </Link>
  );
}
