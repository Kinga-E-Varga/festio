"use client";

import { useTranslations } from "next-intl";
import { type CSSProperties, useEffect, useRef, useState } from "react";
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
import { usePackageLabel } from "@/components/create/PackagePrice";
import { PACKAGE_IDS } from "@/lib/packages";
import type { PackageId } from "@/types/dashboard";
import type { CreateTemplate, TypeChoice } from "@/types/draft";
import { MoreTemplates } from "./MoreTemplates";
import { PickCard } from "./PickCard";

type Kind = CreateTemplate["type"];

/** The packages in the order they are offered: cheapest first. */

/** Each template's picture, as the modular picker draws its covers, this wide. */
const PICTURE_WIDTH = 100;
const PICTURE_HEIGHT = Math.round(PICTURE_WIDTH * PREVIEW_SHAPE);
const CARD_SIZE = {
  "--card-h": `${PICTURE_HEIGHT}px`,
  "--card-shrink": String(PICTURE_HEIGHT / (PICTURE_HEIGHT + 12)),
} as CSSProperties;

/**
 * The Design tab's top on an event being made: its Type, the package a
 * template needs (Free, Standard or Signature, each with its price), then
 * that package's templates as pictures, the current one marked (a Signature
 * invitation's instead says which it started from), and the gallery for the rest. Picking a package only shows its templates; picking
 * a template moves to it (to the other editor when it is built the other
 * way, `simple` or `modular`). On a made event the same, without prices,
 * with only what its package covers, and `upgrade` rolled out under its
 * choices: the packages above it (`PackageUpgrades`).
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
  const tPackages = useTranslations("Packages");
  const withPrice = usePackageLabel();
  const all = Object.values(choice.templates);
  const made = choice.owned !== undefined;
  /*
   * A made event that is paid for (`owned` past Free) costs the
   * same on a Free template as on a Standard one: they are one choice there,
   * Standard. A draft keeps Free apart for its price, a Free event for what
   * it may use.
   */
  const paid = made && choice.owned !== "free";
  const tierOf = (template: CreateTemplate): PackageId =>
    paid && template.package === "free" ? "standard" : template.package;
  const own = choice.templates[current]
    ? tierOf(choice.templates[current])
    : "free";
  const [shown, setShown] = useState<PackageId>(own);
  const list = all.filter((template) => tierOf(template) === shown);
  /* A Signature invitation only started from its template: it says so, and none is the current one. */
  const started = choice.templates[current]?.type === "modular";
  const templateName = choice.templates[current]?.name ?? "";
  const currentName =
    started && templateName
      ? t("startedFrom", { name: templateName })
      : templateName;

  /* On a made event the package is paid: the names alone. */
  const name = (tier: PackageId) => tPackages(`${tier}.name`);
  const label = (tier: PackageId) => (made ? name(tier) : withPrice(tier));
  /* Only the packages with a template the host may pick. */
  const tiers = PACKAGE_IDS.filter((tier) =>
    all.some((template) => tierOf(template) === tier),
  );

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
          options={tiers.map((tier) => ({ value: tier, label: label(tier) }))}
          value={shown}
          onPick={setShown}
          rolls={tiers.length > 1 || Boolean(choice.upgrade)}
          after={choice.upgrade}
        />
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
                : t("pickTemplate", { type: name(shown) })}
            </span>
          }
          lazy
        >
          {list.map((template) => (
            <OptionTip key={template.id} tip={template.name}>
              <button
                type="button"
                aria-pressed={started ? undefined : template.id === current}
                aria-label={template.name}
                onClick={() => {
                  if (started || template.id !== current)
                    onPick(template.id, template.type);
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
  const eventId = choice?.onLeave ? undefined : saving?.eventId;
  const latest = useRef(leaving);
  useEffect(() => {
    latest.current = leaving;
  });
  /* The browser's Back between the two editors hands the work on too; before the router draws the other one. */
  useEffect(() => {
    if (!eventId) return;
    const back = () => {
      const { kind, card, language, questions } = latest.current();
      carryAway(eventId, kind, { language, questions }, card);
    };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, [eventId]);
  return (templateId) => {
    if (choice?.onLeave) {
      choice.onLeave(templateId);
      return;
    }
    if (!eventId) return;
    const { kind, language, questions, card } = leaving();
    carryAway(eventId, kind, { language, questions, picked: true }, card);
    router.push(`/invitations/${eventId}?template=${templateId}`);
  };
}
