"use client";

import { useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";
import { Icon } from "@/components/icons";

/**
 * A bar's down arrow, with "Change" beside it while hovered or
 * focused — "Close" while open. `reveal` is the class that shows the word
 * on focus, as the box's markup decides what counts as focused.
 */
export function RollArrow({
  open,
  reveal,
  action,
}: {
  open: boolean;
  reveal: string;
  /** What it says while shut; left out, "Change". */
  action?: string;
}) {
  const t = useTranslations("DesignTab");
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center gap-1.5 text-neutral-600"
    >
      <span
        className={`text-[12.5px] font-medium opacity-0 transition-opacity group-hover:opacity-100 ${reveal}`}
      >
        {open ? t("close") : (action ?? t("change"))}
      </span>
      <Icon
        name="chevron"
        className={`size-5 transition-transform ${open ? "rotate-180" : ""}`}
      />
    </span>
  );
}

/**
 * Rolls out by growing its one grid row from nothing to its height; while
 * shut it is out of the tab order. Its child must clip (`overflow-hidden`).
 * `lazy` mounts the child only while open, and while it rolls back — for
 * forms too heavy to keep under every card.
 */
export function RollPanel({
  id,
  open,
  children,
  lazy = false,
}: {
  id: string;
  open: boolean;
  children: ReactNode;
  lazy?: boolean;
}) {
  const [shown, setShown] = useState(open);
  /* Opening mounts it at once, so it rolls out with its content. */
  if (lazy && open && !shown) setShown(true);

  return (
    <div
      id={id}
      inert={!open}
      onTransitionEnd={(event) => {
        if (lazy && !open && event.target === event.currentTarget)
          setShown(false);
      }}
      className={`grid transition-[grid-template-rows] duration-300 ease-out ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
    >
      {!lazy || shown ? children : null}
    </div>
  );
}
