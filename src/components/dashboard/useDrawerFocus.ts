import { useCallback, useEffect, useRef, type RefObject } from "react";

/**
 * A drawer's focus (the nav drawers, the gallery's filter panel): in to
 * `panel` as it opens, back to where it was (the button that opened it) as it
 * shuts, unless a link in it shut it, when the new page
 * takes over. Returns the call a link's press makes to say so.
 */
export function useDrawerFocus(
  open: boolean,
  panel: RefObject<HTMLElement | null>,
) {
  const viaLink = useRef(false);

  useEffect(() => {
    if (!open) return;
    const back =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    viaLink.current = false;
    panel.current?.focus();
    return () => {
      if (!viaLink.current) back?.focus();
    };
  }, [open, panel]);

  return useCallback(() => {
    viaLink.current = true;
  }, []);
}
