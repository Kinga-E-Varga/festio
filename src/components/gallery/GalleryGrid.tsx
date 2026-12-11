"use client";

import type { CSSProperties, ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { LINK_TEXT } from "@/components/dashboard/styles";
import { matchesFilters, parseFilters, type GalleryEntry } from "@/lib/gallery";
import { FilterBar, showFilters } from "./FilterBar";
import { CARD_VARS, FRAMED, GRID, PICTURE, PREVIEW_BOX } from "./styles";

/** For now: how many empty boxes follow the real cards. */
const PLACEHOLDERS = 9;

/**
 * The filters and the cards they leave. Every card came with the page; the
 * filters, read from the address, only hide the ones that don't match, so
 * a change never waits on the server.
 */
export function GalleryGrid({
  cards,
}: {
  /** Every template's card (`GalleryCard`), by name. */
  cards: { entry: GalleryEntry; card: ReactNode }[];
}) {
  const t = useTranslations("Gallery");
  const filters = parseFilters(new URLSearchParams(useSearchParams()));
  const shown = cards.filter(({ entry }) => matchesFilters(entry, filters));

  return (
    <div className="flex flex-col gap-10">
      <FilterBar filters={filters} shown={shown.length} />
      {shown.length ? (
        <ul style={CARD_VARS as CSSProperties} className={GRID}>
          {shown.map(({ entry, card }) => (
            <li key={entry.id}>{card}</li>
          ))}
          {/* For now: empty boxes after the real cards, to see the grid filled out. */}
          {Array.from({ length: PLACEHOLDERS }, (_, index) => (
            <li key={`placeholder-${index}`} aria-hidden="true">
              <span className="flex flex-col gap-2.5">
                <span
                  className={`${PICTURE} ${PREVIEW_BOX} ${FRAMED} bg-neutral-200`}
                />
                <span className="h-4 w-32 rounded-ui bg-neutral-200" />
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-12 text-center muted-text">
          {t("none")}{" "}
          <button
            type="button"
            onClick={() => showFilters({})}
            className={LINK_TEXT}
          >
            {t("clear")}
          </button>
        </p>
      )}
    </div>
  );
}
