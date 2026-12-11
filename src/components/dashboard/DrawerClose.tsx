"use client";

import { useTranslations } from "next-intl";

/**
 * A nav drawer's way out for screen readers and keys: its first stop, unseen
 * until a key brings focus to it, then a small labelled button in the
 * drawer's top corner. The drawers have no X on screen; a tap beside them
 * closes them.
 */
export function DrawerClose({
  onClick,
  className = "",
}: {
  onClick: () => void;
  className?: string;
}) {
  const t = useTranslations("Nav");
  return (
    <button
      type="button"
      onClick={onClick}
      className={`sr-only focus-visible:not-sr-only focus-visible:absolute focus-visible:top-2.5 focus-visible:right-2.5 focus-visible:z-10 focus-visible:rounded-ui focus-visible:bg-white focus-visible:px-3 focus-visible:py-1.5 focus-visible:row-text focus-visible:shadow-menu ${className}`}
    >
      {t("closeMenu")}
    </button>
  );
}
