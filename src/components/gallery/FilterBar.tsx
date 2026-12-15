"use client";

import { type CSSProperties, useCallback, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { FoldChevron, Icon } from "@/components/icons";
import { useDismiss } from "@/components/dashboard/event-nav/useDismiss";
import { useDrawerFocus } from "@/components/dashboard/useDrawerFocus";
import {
  BTN_PRIMARY,
  BUTTON,
  LINK_TEXT,
  MENU_BOX,
  MENU_ROW,
} from "@/components/dashboard/styles";
import {
  COLOR_CHOICES,
  FILTER_KEYS,
  FILTER_OPTIONS,
  filterQuery,
  type ColorChoice,
  type FilterKey,
  type GalleryFilters,
} from "@/lib/gallery";
import { CHIP, CHIP_ON, FILTER_OFF, FILTER_SET, SWATCH } from "./styles";
import { useFilterLabels } from "./useFilterLabels";

type Pick = (key: FilterKey, value: string | undefined) => void;

/**
 * The filters as the page's new address, in the browser alone: Next keeps
 * `useSearchParams` in step, so the cards follow without asking the server,
 * and each pick is a history entry Back returns through.
 */
export function showFilters(filters: GalleryFilters) {
  /* A draft the host came with stays in the address, for the cards' links. */
  const draft = new URLSearchParams(window.location.search).get("draft");
  const query = new URLSearchParams(filterQuery(filters));
  if (draft) query.set("draft", draft);
  window.history.pushState(
    null,
    "",
    `${window.location.pathname}${query.size ? `?${query}` : ""}`,
  );
}

/**
 * The gallery's filters: a row of dropdowns from `nav` up, one Filters
 * button below it that opens them in a panel from the foot of the screen.
 * Every choice is a new address (`showFilters`), so Back steps through them.
 */
export function FilterBar({
  filters,
  shown,
}: {
  filters: GalleryFilters;
  /** How many cards the filters leave, for the panel's button. */
  shown: number;
}) {
  const pick: Pick = (key, value) => showFilters({ ...filters, [key]: value });
  const clear = () => showFilters({});

  return (
    <>
      <div className="flex flex-wrap items-center justify-center gap-2 max-nav:hidden">
        {FILTER_KEYS.map((key) => (
          <FilterMenu
            key={key}
            filterKey={key}
            value={filters[key]}
            pick={pick}
          />
        ))}
        <ClearLink filters={filters} clear={clear} />
      </div>
      <FilterPanel filters={filters} shown={shown} pick={pick} clear={clear} />
    </>
  );
}

function ClearLink({
  filters,
  clear,
}: {
  filters: GalleryFilters;
  clear: () => void;
}) {
  const t = useTranslations("Gallery");
  if (!FILTER_KEYS.some((key) => filters[key])) return null;
  return (
    <button type="button" onClick={clear} className={`${LINK_TEXT} ml-1`}>
      {t("clear")}
    </button>
  );
}

/** A colour family's dot, before its name. */
function Swatch({ color }: { color: ColorChoice }) {
  return (
    <span
      aria-hidden="true"
      style={{ "--swatch": COLOR_CHOICES[color] } as CSSProperties}
      className={SWATCH}
    />
  );
}

/** One filter's dropdown: its name and choice on the button, All and the options under it. */
function FilterMenu({
  filterKey,
  value,
  pick,
}: {
  filterKey: FilterKey;
  value: string | undefined;
  pick: Pick;
}) {
  const t = useTranslations("Gallery");
  const labels = useFilterLabels();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, root, close);
  const id = `filter-${filterKey}`;
  /* A choice, or Escape, hands focus back to the button; a press elsewhere keeps it where it went. */
  const choose = (next: string | undefined) => {
    close();
    button.current?.focus();
    pick(filterKey, next);
  };

  return (
    <div
      ref={root}
      className="relative"
      onKeyDown={(event) => {
        if (open && event.key === "Escape") button.current?.focus();
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((current) => !current)}
        className={`${BUTTON} ${value ? FILTER_SET : FILTER_OFF}`}
      >
        {labels.name(filterKey)}
        {value ? `: ${labels.option(filterKey, value)}` : null}
        <FoldChevron open={open} className="size-3.5" strokeWidth={2} />
      </button>
      <ul
        id={id}
        hidden={!open}
        className={`${MENU_BOX} top-full left-0 mt-1 min-w-48`}
      >
        {[undefined, ...FILTER_OPTIONS[filterKey]].map((option) => (
          <li key={option ?? "all"}>
            <button
              type="button"
              aria-pressed={option === value}
              onClick={() => choose(option)}
              className={`${MENU_ROW} aria-pressed:font-semibold`}
            >
              {filterKey === "color" && option ? (
                <Swatch color={option as ColorChoice} />
              ) : null}
              {option ? labels.option(filterKey, option) : t("all")}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Below `nav`: the Filters button, and the panel it slides up from the foot
 * of the screen, each filter's options as chips.
 */
function FilterPanel({
  filters,
  shown,
  pick,
  clear,
}: {
  filters: GalleryFilters;
  shown: number;
  pick: Pick;
  clear: () => void;
}) {
  const t = useTranslations("Gallery");
  const labels = useFilterLabels();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, root, close);
  useDrawerFocus(open, panel);
  const set = FILTER_KEYS.filter((key) => filters[key]).length;

  return (
    <div
      ref={root}
      className="flex justify-center nav:hidden"
      data-scroll-lock={open || undefined}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls="gallery-filters"
        onClick={() => setOpen((current) => !current)}
        className={`${BUTTON} ${FILTER_OFF}`}
      >
        <Icon name="list" className="size-4" strokeWidth={1.75} />
        {t("filters")}
        {set ? ` (${set})` : null}
      </button>

      <div
        aria-hidden="true"
        onClick={close}
        className={`fixed inset-0 z-50 bg-neutral-950/30 transition-opacity ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />
      <div
        ref={panel}
        id="gallery-filters"
        role="dialog"
        aria-modal={open || undefined}
        aria-label={t("filters")}
        tabIndex={-1}
        inert={!open}
        className={`fixed inset-x-0 bottom-0 z-50 flex max-h-[85vh] flex-col rounded-t-ui bg-neutral-50 shadow-drawer outline-none transition-[translate] duration-200 ease-out ${open ? "translate-y-0" : "translate-y-full"}`}
      >
        <div className="flex flex-col gap-5 overflow-y-auto px-5 pt-5 pb-4">
          {FILTER_KEYS.map((key) => (
            <fieldset key={key} className="flex flex-col gap-2">
              <legend className="mb-2 label-caps">{labels.name(key)}</legend>
              <div className="flex flex-wrap gap-2">
                {[undefined, ...FILTER_OPTIONS[key]].map((option) => (
                  <button
                    key={option ?? "all"}
                    type="button"
                    aria-pressed={option === filters[key]}
                    onClick={() => pick(key, option)}
                    className={`${CHIP} ${option === filters[key] ? CHIP_ON : FILTER_OFF}`}
                  >
                    {key === "color" && option ? (
                      <Swatch color={option as ColorChoice} />
                    ) : null}
                    {option ? labels.option(key, option) : t("all")}
                  </button>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-neutral-200 px-5 py-3">
          <ClearLink filters={filters} clear={clear} />
          <button
            type="button"
            onClick={close}
            className={`${BTN_PRIMARY} ml-auto`}
          >
            {t("show", { count: shown })}
          </button>
        </div>
      </div>
    </div>
  );
}
