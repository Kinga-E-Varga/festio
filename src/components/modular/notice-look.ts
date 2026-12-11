import type { NoticeLook } from "@/components/invitation/notice-look";
import { cornerVars } from "@/modular/corners";
import { LABEL, SKIN } from "@/modular/sections/rsvp/skin";
import { BODY, BODY_SM, CORNER, H3, MUTED } from "@/modular/styles";
import { modularVars, pageFace } from "@/modular/vars";
import type { ModularDesign } from "@/types/modular";

/**
 * A modular invitation's: the page its own ground, the surface with the
 * host's pattern when one is set; the box always the second surface, in the
 * host's corners; the words in the pair's faces, the field and button as
 * the reply form's on the invitation.
 */
export function modularNoticeLook(design: ModularDesign): NoticeLook {
  const { palette, fontPair, pattern, corners } = design;
  return {
    page: {
      className: `${pageFace(fontPair)} bg-[var(--m-surface)] ${pattern?.className ?? ""}`,
      style: { ...modularVars(palette, fontPair), ...cornerVars(corners) },
    },
    box: `bg-[var(--m-surface-alt)] ${CORNER}`,
    skin: {
      title: `${H3} text-center`,
      note: `${BODY_SM} ${MUTED} text-center text-balance`,
      line: `${BODY} text-center text-balance text-[color:var(--m-ink)]`,
      label: LABEL,
      input: SKIN.input,
      submit: SKIN.submit,
      warning: SKIN.warning,
    },
  };
}
