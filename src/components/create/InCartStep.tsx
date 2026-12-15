"use client";

import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import {
  ALERT,
  BTN_GHOST_LIGHT,
  BTN_PRIMARY,
} from "@/components/dashboard/styles";
import { TemplatePicture } from "@/components/gallery/TemplatePicture";
import { Icon } from "@/components/icons";
import { Link } from "@/i18n/navigation";
import { formatDay } from "@/lib/event";
import type { Language } from "@/lib/language";
import type { PackageId } from "@/types/dashboard";
import type { CreateTemplate, Draft } from "@/types/draft";
import { PACKAGES } from "@/lib/packages";
import { CartTotal } from "./CartRow";
import { STEP_ACTIONS, STEP_FORM } from "./styles";

/** The event's small picture in the summary. */
const PICTURE_WIDTH = 64;

/**
 * Step 4: the details are done, so the event is in the cart, as a shop says
 * so: the event (its picture, name and date, Card or Website and package, its
 * price at the right, over the cart total's; the cart's rule: one Free event
 * a checkout), why it is Standard on a free
 * template (`notice`), the cart's count and total when more is in it, then
 * another event or the cart's Checkout.
 */
export function InCartStep({
  draft,
  template,
  picture,
  pack,
  notice,
  cart,
}: {
  draft: Draft;
  template: CreateTemplate;
  picture: ReactNode;
  pack: PackageId;
  notice: string | null;
  /** Every event in the cart, this one included, and their total in RON. */
  cart: { count: number; total: number };
}) {
  const t = useTranslations("Create");
  const tPackages = useTranslations("Packages");
  const language = useLocale() as Language;

  return (
    <div className={STEP_FORM}>
      <p className="flex items-center gap-2 name-text">
        <Icon
          name="check"
          className="size-4 shrink-0 text-primary-700"
          strokeWidth={2.5}
        />
        {t("inCart")}
      </p>
      <div className="flex items-start gap-3">
        <TemplatePicture width={PICTURE_WIDTH}>{picture}</TemplatePicture>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p
            title={draft.details.title}
            className="truncate item-face text-neutral-900"
          >
            {draft.details.title}
          </p>
          <p className="muted-text">{formatDay(draft.date, language)}</p>
          <p className="muted-text">
            {t("invitationKind", { kind: template.type })}
          </p>
          <p className="muted-text">
            {tPackages("tag", { name: tPackages(`${pack}.name`) })}
          </p>
        </div>
        <span className="shrink-0 strong-text">
          {tPackages("amount", { amount: PACKAGES[pack].price })}
        </span>
      </div>
      {notice ? (
        <p role="status" className={ALERT}>
          {notice}
        </p>
      ) : null}
      {cart.count > 1 ? (
        <CartTotal
          label={t("cartTotal", { count: cart.count })}
          amount={cart.total}
        />
      ) : null}
      <div className={STEP_ACTIONS}>
        <Link href="/create" className={BTN_GHOST_LIGHT}>
          {t("createAnother")}
        </Link>
        <Link href="/checkout" className={BTN_PRIMARY}>
          {t("goToCheckout")}
        </Link>
      </div>
    </div>
  );
}
