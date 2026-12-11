"use client";

import { useTranslations } from "next-intl";
import { FoldChevron } from "@/components/icons";
import { LanguageDropdown } from "@/components/dashboard/LanguageMenu";

/**
 * Switches the host app's own language, independent of any invitation's
 * `language` field: the footer's, the current language's code in a green
 * box that opens the language list above it, as the page ends under it. Keeps the
 * current page, just re-resolved under the new locale prefix (or unprefixed,
 * for English).
 */
export function LanguageSwitcher() {
  const t = useTranslations("LanguageSwitcher");

  return (
    <LanguageDropdown
      buttonClassName="flex cursor-pointer items-center gap-1.5 rounded-ui bg-primary-900 px-2.5 py-1 text-[11px] font-semibold tracking-[0.06em] text-neutral-100 transition-colors hover:bg-primary-800"
      menuClassName="right-0 w-48"
      face={(open, locale) => (
        <>
          <span aria-hidden="true">{t(locale)}</span>
          <FoldChevron open={open} className="size-3.5" strokeWidth={2} />
        </>
      )}
    />
  );
}
