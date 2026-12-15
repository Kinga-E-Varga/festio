"use client";

import { useTranslations } from "next-intl";
import type { CSSProperties } from "react";
import { EditorHeading } from "@/components/dashboard/event-editor/EditorSection";
import { ModularCover } from "@/components/gallery/GalleryPreview";
import { TemplatePicture } from "@/components/gallery/TemplatePicture";
import { PREVIEW_SHAPE } from "@/components/dashboard/styles";
import type { Language } from "@/lib/language";
import { DEFAULT_BASICS } from "@/modular/defaults";
import { coverDesign, initialState } from "@/modular/state";
import type { ModularLibrary } from "@/types/modular";
import { MoreTemplates } from "@/components/editor/MoreTemplates";
import { OPTION_CARD, OptionTip, RollOut } from "./RollOut";

/** Each template's picture: its cover, as the gallery draws it, this wide. */
const PICTURE_WIDTH = 100;
const PICTURE_HEIGHT = Math.round(PICTURE_WIDTH * PREVIEW_SHAPE);

/** The card's height and its shrink on hover or when picked, so its ring fits its own room (`OPTION_CARD`). */
const CARD_SIZE = {
  "--card-h": `${PICTURE_HEIGHT}px`,
  "--card-shrink": String(PICTURE_HEIGHT / (PICTURE_HEIGHT + 12)),
} as CSSProperties;

interface TemplatePickerProps {
  library: ModularLibrary;
  /** The invitation's language: the covers' sample words. */
  language: Language;
  current: string;
  onPick: (id: string) => void;
  /** On an event being made: the gallery, for every template. */
  moreTemplates?: string;
}

/**
 * The template the design started from: the box with its name, and each
 * template's cover as its card (the gallery's picture, sample words in the
 * invitation's language), its name in the tip. The covers are drawn only
 * while the choices are out.
 */
export function TemplatePicker({
  library,
  language,
  current,
  onPick,
  moreTemplates,
}: TemplatePickerProps) {
  const t = useTranslations("DesignTab");
  const { templates } = library;
  const name = templates.find(({ id }) => id === current)?.name ?? "";

  return (
    <div
      role="group"
      aria-labelledby="design-heading-template"
      className="mb-8 flex flex-col"
    >
      <EditorHeading id="design-heading-template" title={t("template")} />
      <RollOut
        id="design-templates"
        label={`${t("template")}: ${name}`}
        icon="templates"
        // The frame is mostly outline, so the app's own 1.5 already matches the others.
        iconStroke={1.5}
        summary={<span className="min-w-0">{name}</span>}
        lazy
      >
        {templates.map((template) => {
          const design = coverDesign(
            initialState(template, library, language),
            library,
          );
          return (
            <OptionTip key={template.id} tip={template.name}>
              <button
                type="button"
                aria-pressed={template.id === current}
                aria-label={template.name}
                onClick={() => onPick(template.id)}
                style={CARD_SIZE}
                className={OPTION_CARD}
              >
                <TemplatePicture width={PICTURE_WIDTH}>
                  {design ? (
                    <ModularCover
                      design={design}
                      basics={DEFAULT_BASICS}
                      language={language}
                    />
                  ) : null}
                </TemplatePicture>
              </button>
            </OptionTip>
          );
        })}
      </RollOut>
      {moreTemplates ? (
        <div className="mt-3 flex">
          <MoreTemplates href={moreTemplates} />
        </div>
      ) : null}
    </div>
  );
}
