"use client";

import { useTranslations } from "next-intl";
import { type CSSProperties, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import type { InvitationSaving } from "@/types/dashboard";
import type { StoredQuestion } from "@/db/schemas/event";
import type { Language } from "@/lib/language";
import { type CarriedCard, carryAway } from "./carry";
import { EditorHeading } from "@/components/dashboard/event-editor/EditorSection";
import { PREVIEW_SHAPE } from "@/components/dashboard/styles";
import { TemplatePicture } from "@/components/gallery/TemplatePicture";
import {
  OPTION_CARD,
  OptionTip,
  RollOut,
} from "@/components/modular/design/RollOut";
import { PACKAGES } from "@/lib/packages";
import type { CreateTemplate, TypeChoice } from "@/types/draft";
import { MoreTemplates } from "./MoreTemplates";
import { PickCard } from "./PickCard";

type Kind = CreateTemplate["type"];

/** The types in the order they are offered: cheapest first. */
const KINDS: readonly Kind[] = ["simple", "modular"];

/** Each template's picture, as the Website picker draws its covers, this wide. */
const PICTURE_WIDTH = 100;
const PICTURE_HEIGHT = Math.round(PICTURE_WIDTH * PREVIEW_SHAPE);
const CARD_SIZE = {
  "--card-h": `${PICTURE_HEIGHT}px`,
  "--card-shrink": String(PICTURE_HEIGHT / (PICTURE_HEIGHT + 12)),
} as CSSProperties;

/**
 * The Design tab's top on an event being made: its Type (Card or Website,
 * each with its price), then the templates of the type shown, as pictures,
 * the current one marked, and the gallery for the rest. Picking a type only
 * shows its templates; picking a template moves to it. On a made event the
 * same, without prices, with only what its package covers, and `upgrade`
 * under the Type when the Website isn't.
 */
export function TypePicker({
  choice,
  current,
  moreTemplates,
  onPick,
}: {
  choice: TypeChoice;
  /** The template the editor shows. */
  current: string;
  moreTemplates?: string;
  onPick: (id: string, kind: Kind) => void;
}) {
  const t = useTranslations("DesignTab");
  const tGallery = useTranslations("Gallery");
  const tPackages = useTranslations("Packages");
  const all = Object.values(choice.templates);
  const own = choice.templates[current]?.type ?? "simple";
  const [shown, setShown] = useState<Kind>(own);
  const list = all.filter(({ type }) => type === shown);
  const currentName = choice.templates[current]?.name ?? "";

  /* A type's price: one package, or its cheapest to its dearest. */
  function priceOf(kind: Kind): string {
    const prices = all
      .filter(({ type }) => type === kind)
      .map((template) => PACKAGES[template.package].price);
    const low = Math.min(...prices);
    const high = Math.max(...prices);
    const price = (amount: number) => tPackages("price", { amount });
    return low === high ? price(low) : `${price(low)} – ${price(high)}`;
  }

  /* On a made event the package is paid: the types alone. */
  const label = (kind: Kind) =>
    choice.upgrade !== undefined
      ? tGallery(`types.${kind}`)
      : `${tGallery(`types.${kind}`)} · ${priceOf(kind)}`;
  /* Only the types with a template the host may pick. */
  const kinds = KINDS.filter((kind) => all.some(({ type }) => type === kind));

  return (
    <>
      <div
        role="group"
        aria-labelledby="design-heading-type"
        className="mb-8 flex flex-col"
      >
        <EditorHeading id="design-heading-type" title={t("type")} />
        <PickCard
          id="design-types"
          label={t("type")}
          icon="layers"
          name={label(shown)}
          options={kinds.map((kind) => ({ value: kind, label: label(kind) }))}
          value={shown}
          onPick={setShown}
          rolls={kinds.length > 1}
        />
        {choice.upgrade}
      </div>
      <div
        role="group"
        aria-labelledby="design-heading-template"
        className="mb-8 flex flex-col"
      >
        <EditorHeading id="design-heading-template" title={t("template")} />
        <RollOut
          key={shown}
          startOpen={shown !== own}
          id="design-templates"
          label={`${t("template")}: ${currentName}`}
          icon="templates"
          iconStroke={1.5}
          summary={
            <span className="min-w-0">
              {shown === own
                ? currentName
                : t("pickTemplate", { type: tGallery(`types.${shown}`) })}
            </span>
          }
          lazy
        >
          {list.map((template) => (
            <OptionTip key={template.id} tip={template.name}>
              <button
                type="button"
                aria-pressed={template.id === current}
                aria-label={template.name}
                onClick={() => {
                  if (template.id !== current) onPick(template.id, shown);
                }}
                style={CARD_SIZE}
                className={OPTION_CARD}
              >
                <TemplatePicture width={PICTURE_WIDTH}>
                  {choice.pictures[template.id]}
                </TemplatePicture>
              </button>
            </OptionTip>
          ))}
        </RollOut>
        {moreTemplates ? (
          <div className="mt-3 flex">
            <MoreTemplates href={moreTemplates} />
          </div>
        ) : null}
      </div>
    </>
  );
}

/** What an editor hands on when the host picks the other type's template on a made event. */
export interface Leaving {
  kind: CarriedCard["card"]["kind"];
  language: Language;
  questions: StoredQuestion[];
  /** This type's card, when the host changed it: kept in the browser until Save. */
  card: CarriedCard | null;
}

/**
 * Where a picked template of another editor goes: a draft's own way
 * (`onLeave`), else, on a made event, its editor opened on that template,
 * with what this one hands on (`leaving`) carried there, unsaved until Save.
 */
export function useTemplateLeave(
  choice: TypeChoice | undefined,
  saving: InvitationSaving | undefined,
  leaving: () => Leaving,
): (templateId: string) => void {
  const router = useRouter();
  return (templateId) => {
    if (choice?.onLeave) {
      choice.onLeave(templateId);
      return;
    }
    if (!saving) return;
    const { kind, language, questions, card } = leaving();
    carryAway(saving.eventId, kind, { language, questions }, card);
    router.push(`/invitations/${saving.eventId}?template=${templateId}`);
  };
}
