"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { SearchField } from "@/components/dashboard/SearchField";
import { Icon } from "@/components/icons";
import { SectionBar } from "@/components/editor/SectionBar";
import {
  BOX_MARK,
  BOX_MARK_STROKE,
  SECTION_CARD,
  SECTION_REVEAL,
} from "@/components/editor/styles";
import { LANGUAGE_NAMES, LANGUAGES, type Language } from "@/lib/language";

/** A language's box: a section card, a darker neutral hovered, as a style's band. */
const LANGUAGE_BOX = `${SECTION_CARD} relative transition-colors hover:bg-neutral-300`;

/** Letters only, no accents or case, so "roman" finds Română. */
function plain(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

/**
 * The Language tab of both invitation editors: what it is for, a search,
 * then every language in its own box, named in its own language and sorted
 * by that name, the current one ticked.
 */
export function LanguageTab({
  value,
  onChange,
}: {
  value: Language;
  onChange: (language: Language) => void;
}) {
  const t = useTranslations("HostEditor");
  const tCode = useTranslations("LanguageSwitcher");
  const [query, setQuery] = useState("");
  const wanted = plain(query.trim());
  const shown = [...LANGUAGES]
    .sort((a, b) => LANGUAGE_NAMES[a].localeCompare(LANGUAGE_NAMES[b]))
    .filter(
      (code) =>
        plain(LANGUAGE_NAMES[code]).includes(wanted) ||
        plain(code).includes(wanted),
    );

  return (
    <div className="mb-8 flex flex-col gap-4">
      <p className="hint-text">{t("languageHint")}</p>
      <SearchField
        query={query}
        onQuery={setQuery}
        label={t("languageSearch")}
      />
      {shown.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {shown.map((code) => (
            <li key={code} className={LANGUAGE_BOX}>
              {/* The whole box picks it; the bar under it only draws. */}
              <button
                type="button"
                lang={code}
                aria-label={LANGUAGE_NAMES[code]}
                aria-pressed={code === value}
                onClick={() => {
                  if (code !== value) onChange(code);
                }}
                className={SECTION_REVEAL}
              />
              <SectionBar
                mark={
                  code === value ? (
                    <Icon
                      name="check"
                      className={`${BOX_MARK} w-[22px]`}
                      strokeWidth={BOX_MARK_STROKE}
                    />
                  ) : null
                }
                name={LANGUAGE_NAMES[code]}
                arrow={
                  <span className="hint-text tracking-[0.06em]">
                    {tCode(code)}
                  </span>
                }
              />
            </li>
          ))}
        </ul>
      ) : (
        <p className="meta-text">{t("languageNone")}</p>
      )}
    </div>
  );
}
