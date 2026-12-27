"use client";

import { type ReactNode, useCallback, useRef, useState } from "react";
import { useDismiss } from "@/components/dashboard/event-nav/useDismiss";
import { MENU_SURFACE } from "@/components/dashboard/styles";

/**
 * One of the landing bar's icons and what it opens: a box floating under
 * it, the dashboard's light menu box, holding what the dashboard's side
 * panel shows for it under the same title. A press outside or Escape
 * closes it.
 */
export function HeaderPopover({
  id,
  label,
  title,
  buttonClassName,
  button,
  children,
}: {
  id: string;
  /** What the icon says to screen readers. */
  label: string;
  title: string;
  buttonClassName: string;
  /** The icon, and its count if any. */
  button: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, rootRef, close);

  return (
    /*
     * The box's top is `--spacing-menu-drop` under its icon, like the dashboard's menus. Below `sm` it is placed
     * in the bar (`TOP_BAR`), under the 32px icons' row, its right edge the bar's side room, the last icon's edge:
     * the cart's icon sits too far in for the box to fit 320px hanging from it. From `sm` it hangs from its own
     * icon, right edges in line.
     */
    <div ref={rootRef} className="sm:relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        aria-label={label}
        onClick={() => setOpen((current) => !current)}
        className={buttonClassName}
      >
        {button}
      </button>

      {/* A link inside leaves the page, so it closes the box too. */}
      <div
        id={id}
        role="region"
        aria-label={title}
        hidden={!open}
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("a")) close();
        }}
        className={`absolute top-[calc(50%+1rem+var(--spacing-menu-drop))] right-4 z-10 w-72 max-w-[calc(100vw-2rem)] text-neutral-800 sm:top-[calc(100%+var(--spacing-menu-drop))] sm:right-0 sm:w-max sm:max-w-96 sm:min-w-72 ${MENU_SURFACE}`}
      >
        {/* The gaps above and below the list are the title's and the box's, outside the scroll, so the list scrolls under neither. */}
        <h2 className="px-[18px] pt-4 pb-3 card-title">{title}</h2>
        <div className="side-scroll mb-4 max-h-[60vh] overflow-y-auto px-[18px] light-scroll">
          {children}
        </div>
      </div>
    </div>
  );
}
