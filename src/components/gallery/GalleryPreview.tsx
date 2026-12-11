"use client";

import type { ReactNode } from "react";
import { PREVIEW_PAGE_WIDTH } from "@/components/dashboard/styles";
import { ScaledStage, stageScale } from "@/components/invitation/ScaledStage";
import { ModularInvitation } from "@/components/modular/ModularInvitation";
import { inviteTheme } from "@/lib/invitation";
import type { Language } from "@/lib/language";
import type { InvitationTemplate } from "@/types/invitation";
import type { InvitationBasics, ModularDesign } from "@/types/modular";
import { PAGE, PAGE_HEIGHT } from "./styles";

/**
 * A modular template's cover, laid out at the picture's page size and
 * shrunk to the card. `inert`, so nothing in it is reachable, and its
 * motion rests (the drawn covers pause in an inert page).
 */
export function ModularCover({
  design,
  basics,
  language,
}: {
  design: ModularDesign;
  basics: InvitationBasics;
  language: Language;
}) {
  return (
    <div inert className={PAGE}>
      <ModularInvitation
        design={design}
        basics={basics}
        language={language}
        hero={`${PAGE_HEIGHT}px`}
      />
    </div>
  );
}

/**
 * A simple template's card alone: no page ground, no shadow, as large as
 * fits the picture, at one scale worked out here, never measured. Its
 * palette and fonts still come from the template (`inviteTheme`).
 */
export function SimpleCard({
  template,
  children,
}: {
  template: InvitationTemplate;
  /** The card, drawn on the server with the template's sample values. */
  children: ReactNode;
}) {
  const theme = inviteTheme(template, { ground: false });
  const design = { ...template.design, shadow: null };
  /* A hair under the exact fit, so rounding never tips the stage into scrolling. */
  const scale =
    Math.floor(stageScale(design, PREVIEW_PAGE_WIDTH, PAGE_HEIGHT) * 1000) /
    1000;

  return (
    <div inert style={theme.style} className={`${theme.className} ${PAGE}`}>
      {/* The stage fills a flex box: on its own it takes only its card's height. */}
      <div className="flex size-full">
        <ScaledStage {...design} scale={scale}>
          {children}
        </ScaledStage>
      </div>
    </div>
  );
}
