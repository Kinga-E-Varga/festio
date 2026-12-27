"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { SUBBOX } from "@/components/dashboard/styles";
import { pad } from "@/lib/event";
import { RollArrow, RollPanel } from "./RollPanel";
import { SectionBar } from "./SectionBar";
import { BOX_MARK, SECTION_CARD, SECTION_REVEAL } from "./styles";

/**
 * One card of a Content tab, simple or modular: its number and name on a
 * bar, its fields rolling out under it. Kept mounted only while open or
 * rolling back: a card's fields are many.
 */
export function ContentCard({
  id,
  panelId,
  number,
  name,
  open,
  onToggle,
  children,
}: {
  /** The card's element id, for the preview's Content button to scroll to. */
  id?: string;
  /** The fields' element id. */
  panelId: string;
  /** Its place on the page, shown as 01, 02… */
  number: number;
  name: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  const t = useTranslations("ContentTab");

  return (
    <div id={id} className="flex flex-col">
      <div className={`${SECTION_CARD} group relative`}>
        <button
          type="button"
          data-reveal
          aria-label={t("open", { section: name })}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          className={SECTION_REVEAL}
        />
        <SectionBar
          mark={
            <span
              aria-hidden="true"
              className={`${BOX_MARK} flex items-center font-serif text-[20px] leading-none tabular-nums`}
            >
              {pad(number)}
            </span>
          }
          name={name}
          arrow={
            <RollArrow
              open={open}
              action={t("edit")}
              reveal="group-has-[[data-reveal]:focus-visible]:opacity-100"
            />
          }
        />
      </div>
      <RollPanel id={panelId} open={open} lazy>
        <div className="overflow-hidden">
          <div
            className={`${SUBBOX} flex flex-col gap-4 rounded-none! border-t-0 border-neutral-400! bg-neutral-50`}
          >
            {children}
          </div>
        </div>
      </RollPanel>
    </div>
  );
}
