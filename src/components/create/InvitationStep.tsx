"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import {
  ALERT,
  BTN_GHOST_LIGHT,
  BTN_PRIMARY,
  PREVIEW_SHAPE,
  TAG,
} from "@/components/dashboard/styles";
import { TemplatePicture } from "@/components/gallery/TemplatePicture";
import { Icon } from "@/components/icons";
import { Link } from "@/i18n/navigation";
import { PACKAGES } from "@/lib/packages";
import type { PackageId } from "@/types/dashboard";
import type { CreateTemplate, Draft } from "@/types/draft";
import { editorFor, galleryFor } from "./links";
import { PackagePrice } from "./PackagePrice";
import {
  PACKAGE_CARD,
  PACKAGE_GRID,
  PAIR_ACTIONS,
  STEP_ACTIONS,
  STEP_FORM,
  SUMMARY_GRID,
} from "./styles";

/**
 * The words beside the picture, in px: the name, the tag and "Package
 * includes:" with their gaps, then each line of the list with its gap.
 */
const WORDS_HEIGHT = 87;
const LINE_HEIGHT = 23;

/** The picture's width: as tall (`PREVIEW_SHAPE`) as the words beside it, so it reaches the list's last line. */
function pictureWidth(lines: number): number {
  return Math.round((WORDS_HEIGHT + lines * LINE_HEIGHT) / PREVIEW_SHAPE);
}

/** The packages, cheapest first: step 2 shows each before a template is picked. */
const PACKAGE_IDS: readonly PackageId[] = ["free", "standard", "custom"];

/** What only some packages give: the templates, then the design, then the seating chart. */
function useOwnLines(): (id: PackageId) => string[] {
  const t = useTranslations("Create.includes");
  return (id) =>
    [
      t(`templates.${id}`),
      id === "custom" ? t("design") : null,
      PACKAGES[id].seating ? t("seating") : null,
    ].filter((line) => line !== null);
}

/** What every package gives. */
function useCommonLines(): string[] {
  const t = useTranslations("Create.includes");
  return [t("questions"), t("print")];
}

/** Everything a package includes: its own lines, then what every package gives. */
function useIncludes(id: PackageId): string[] {
  return [...useOwnLines()(id), ...useCommonLines()];
}

/** Lines, each with a tick. */
function CheckList({ lines }: { lines: string[] }) {
  return (
    <ul className="flex flex-col gap-1 meta-text">
      {lines.map((line) => (
        <li key={line} className="flex items-start gap-1.5">
          <Icon
            name="check"
            className="mt-0.5 size-3.5 shrink-0 text-primary-700"
          />
          {line}
        </li>
      ))}
    </ul>
  );
}

/**
 * Before a template is picked: that it sets the package, what every package
 * includes, then each package with its price and what it adds; in the Free
 * box, `freeNote` when this year's free event is taken (in the cart or saved).
 */
function PackageGuide({ freeNote }: { freeNote: string | null }) {
  const t = useTranslations("Create");
  const tPackages = useTranslations("Packages");
  const own = useOwnLines();
  const common = useCommonLines();

  return (
    <div className="flex flex-col gap-3">
      <p className="name-text">{t("invitationHint")}</p>
      <div className="flex flex-col gap-1.5">
        <p className="label-caps">{t("everyPackage")}</p>
        <CheckList lines={common} />
      </div>
      <ul className={PACKAGE_GRID}>
        {PACKAGE_IDS.map((id) => (
          <li key={id} className={PACKAGE_CARD}>
            <span
              className={`${TAG} self-start border-neutral-300 bg-neutral-150`}
            >
              {tPackages(`${id}.name`)}
            </span>
            {/* "0 RON" for Free here, so the three read alike. */}
            <p className="muted-text">
              {tPackages("amount", { amount: PACKAGES[id].price })}
            </p>
            <CheckList lines={own(id)} />
            {id === "free" && freeNote ? (
              <p role="status" className={`mt-1 ${ALERT}`}>
                {freeNote}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The template a draft uses: its picture, name, kind, the package it is bought as and its price, and what that includes. */
export function TemplateSummary({
  template,
  picture,
  pack,
}: {
  template: CreateTemplate;
  picture: ReactNode;
  /** What it is bought as (the cart's rule): Standard on a free template once this year's free event is taken. */
  pack: PackageId;
}) {
  const t = useTranslations("Create");
  const tGallery = useTranslations("Gallery");
  const includes = useIncludes(pack);

  return (
    <div className={SUMMARY_GRID}>
      <div className="flex min-w-0 flex-col gap-2 sm:col-start-2">
        <p className="name-text">
          {template.name}
          <span className="font-normal muted-text">
            {" "}
            · {tGallery(`types.${template.type}`)}
          </span>
        </p>
        <PackagePrice pack={pack} />
      </div>
      <div className="sm:col-start-1 sm:row-span-2 sm:row-start-1">
        <TemplatePicture width={pictureWidth(includes.length)}>
          {picture}
        </TemplatePicture>
      </div>
      <div className="flex min-w-0 flex-col gap-2 sm:col-start-2 sm:mt-1">
        <p className="item-face text-neutral-800">{t("includesTitle")}</p>
        <CheckList lines={includes} />
      </div>
    </div>
  );
}

/**
 * Step 2: the invitation. Its template, once picked, with Edit invitation
 * and, once it is made, Continue at the foot (the template changes in the
 * editor, or with Change once the step is done); before that, a way to the gallery. A template no
 * longer on Festio says so. `locked` once the event is made: it keeps
 * the template it was made with.
 */
export function InvitationStep({
  draft,
  template,
  picture,
  locked = false,
  onContinue,
  pack,
  notice = null,
  freeNote = null,
}: {
  draft: Draft;
  /** Null when not picked yet, or gone. */
  template: CreateTemplate | null;
  picture: ReactNode;
  locked?: boolean;
  /** What the event is bought as, once a template is picked (the cart's rule). */
  pack: PackageId | null;
  /** Why it is Standard on a free template: shown under the summary. */
  notice?: string | null;
  /** Before a template is picked: why a free one would be Standard, in the Free box. */
  freeNote?: string | null;
  /** Step 3 opens. Offered once the invitation has been made in the editor. */
  onContinue?: () => void;
}) {
  const t = useTranslations("Create");
  const gallery = galleryFor(draft);

  if (!draft.templateId) {
    return (
      <div className={STEP_FORM}>
        <PackageGuide freeNote={freeNote} />
        <div className={STEP_ACTIONS}>
          <Link href={gallery} className={BTN_PRIMARY}>
            {t("chooseInvitation")}
          </Link>
        </div>
      </div>
    );
  }

  if (!template) {
    return (
      <div className="flex flex-col gap-4">
        <p className="body-text">{t("templateGone")}</p>
        <div className={STEP_ACTIONS}>
          <Link href={gallery} className={BTN_PRIMARY}>
            {t("chooseAnother")}
          </Link>
        </div>
      </div>
    );
  }

  if (locked) {
    return (
      <TemplateSummary
        template={template}
        picture={picture}
        pack={pack ?? template.package}
      />
    );
  }

  const edit = editorFor(draft, template.id);

  return (
    <div className={STEP_FORM}>
      <TemplateSummary
        template={template}
        picture={picture}
        pack={pack ?? template.package}
      />
      {notice ? (
        <p role="status" className={ALERT}>
          {notice}
        </p>
      ) : null}
      <div className={PAIR_ACTIONS}>
        <Link
          href={edit}
          className={draft.card ? BTN_GHOST_LIGHT : BTN_PRIMARY}
        >
          {t("editInvitation")}
        </Link>
        {draft.card && onContinue ? (
          <button type="button" onClick={onContinue} className={BTN_PRIMARY}>
            {t("continue")}
          </button>
        ) : null}
      </div>
    </div>
  );
}
