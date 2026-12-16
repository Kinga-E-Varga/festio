"use client";

import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { TemplatePicture } from "@/components/gallery/TemplatePicture";
import { Dialog, DialogActions } from "@/components/dashboard/Dialog";
import {
  BTN_DANGER,
  BTN_GHOST_LIGHT,
  LINK_TEXT,
} from "@/components/dashboard/styles";
import { Icon } from "@/components/icons";
import { Link } from "@/i18n/navigation";
import { formatDay } from "@/lib/event";
import type { Language } from "@/lib/language";
import { PACKAGES } from "@/lib/packages";
import type { PackageId } from "@/types/dashboard";
import type { Draft } from "@/types/draft";
import { flowFor } from "./links";
import { PackageTag } from "./PackagePrice";

/** Checkout's picture, a little larger than Create's In your cart: the page has room. */
const PICTURE_WIDTH = 80;

/**
 * One event in the cart, as the header's cart and Checkout list it: its
 * name, date and package (Checkout's `look`: its picture first, Card or
 * Website invitation, the package as text, Change back to Create under it; in
 * the header's cart the words themselves open it), and Remove at the row's
 * foot, at the left,
 * and its price at the right.
 */
export function CartRow({
  draft,
  pack,
  look,
  note,
  onRemove,
}: {
  draft: Draft;
  pack: PackageId;
  /** Checkout's fuller row, as Create's In your cart: the picture, Card or Website invitation, the package as text. */
  look?: { picture: ReactNode; kind: "simple" | "modular" };
  /** Under the row: Checkout's word on the event that uses the free one. */
  note?: ReactNode;
  onRemove: () => void;
}) {
  const t = useTranslations("Rail");
  const tCreate = useTranslations("Create");
  const tPackages = useTranslations("Packages");
  const language = useLocale() as Language;

  return (
    <li className="flex flex-col items-start gap-2 py-3 first:pt-0 last:pb-0">
      <div className="flex w-full items-start gap-3">
        {look ? (
          <TemplatePicture width={PICTURE_WIDTH}>
            {look.picture}
          </TemplatePicture>
        ) : null}
        <Details
          href={look ? undefined : flowFor(draft.id)}
          className="flex min-w-0 flex-1 flex-col items-start gap-1"
        >
          {/* One line, cut with "…"; the full name on hover. */}
          <span
            title={draft.details.title}
            className="max-w-full truncate item-face text-neutral-900"
          >
            {draft.details.title}
          </span>
          <span className="muted-text">{formatDay(draft.date, language)}</span>
          {look ? (
            <>
              <span className="muted-text">
                {tCreate("invitationKind", { kind: look.kind })}
              </span>
              <span className="muted-text">
                {tPackages("tag", { name: tPackages(`${pack}.name`) })}
              </span>
              <Link
                href={flowFor(draft.id)}
                className={`${LINK_TEXT} mt-1 hint-text`}
              >
                {tCreate("change")}
              </Link>
            </>
          ) : (
            <PackageTag pack={pack} />
          )}
        </Details>
        <span className="shrink-0 strong-text">
          {tPackages("amount", { amount: PACKAGES[pack].price })}
        </span>
      </div>
      {/* At the row's foot, under the picture: the price keeps the right. */}
      <button
        type="button"
        onClick={onRemove}
        className="flex cursor-pointer items-center gap-1 rounded-ui hint-text transition-colors hover:text-danger-800"
      >
        <Icon name="trash" className="size-3.5" strokeWidth={2} />
        {t("cartRemove")}
      </button>
      {note}
    </li>
  );
}

/** The row's words: in the header's cart the whole of them opens Create; at Checkout, Change does. */
function Details({
  href,
  className,
  children,
}: {
  href?: string;
  className: string;
  children: ReactNode;
}) {
  if (!href) return <div className={className}>{children}</div>;
  return (
    <Link
      href={href}
      className={`${className} rounded-ui transition-colors hover:text-accent-900`}
    >
      {children}
    </Link>
  );
}

/**
 * Remove asks first: the event leaves the cart and this browser for good.
 * `made`: a checkout stopped half way had already made the event; only the
 * draft goes, the event stays on the dashboard (deleted there once past).
 */
export function RemoveDraftDialog({
  made = false,
  onKeep,
  onRemove,
}: {
  made?: boolean;
  onKeep: () => void;
  onRemove: () => void;
}) {
  const t = useTranslations("Rail");
  return (
    <Dialog
      title={t("cartRemoveTitle")}
      hint={t(made ? "cartRemoveMadeHint" : "cartRemoveHint")}
      onDismiss={onKeep}
    >
      <DialogActions>
        <button type="button" onClick={onKeep} className={BTN_GHOST_LIGHT}>
          {t("cartKeep")}
        </button>
        <button type="button" onClick={onRemove} className={BTN_DANGER}>
          {t("cartRemoveConfirm")}
        </button>
      </DialogActions>
    </Dialog>
  );
}

/**
 * The cart's total line, bold: its label at the left, the amount ("0 RON"
 * too, as each event's price) at the right. `divided`: a line above it,
 * where nothing else draws one.
 */
export function CartTotal({
  label,
  amount,
  divided = true,
}: {
  label: string;
  amount: number;
  divided?: boolean;
}) {
  const tPackages = useTranslations("Packages");
  return (
    <p
      className={`flex items-baseline justify-between gap-4 body-text ${divided ? "border-t border-neutral-200 pt-3" : ""}`}
    >
      <span className="strong-text">{label}</span>
      <span className="strong-text">{tPackages("amount", { amount })}</span>
    </p>
  );
}
