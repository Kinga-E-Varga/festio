"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import {
  CartRow,
  CartTotal,
  RemoveDraftDialog,
} from "@/components/create/CartRow";
import { useCart } from "@/components/create/useCart";
import { BTN_PRIMARY, CART_LIST } from "@/components/dashboard/styles";
import { Link } from "@/i18n/navigation";
import type { PackageId } from "@/types/dashboard";
import type { Draft } from "@/types/draft";

/**
 * The cart: the browser's events ready to check out (`useCart`), newest
 * first, each opening Create, with what it is bought as; then the total and
 * Checkout. Remove asks first.
 */
export function CartDrafts({
  templatePackages,
  freeEventAt,
}: {
  templatePackages: Record<string, PackageId>;
  /** When the host last used the free event, milliseconds; null = never, or signed out. */
  freeEventAt: number | null;
}) {
  const t = useTranslations("Rail");
  const tCreate = useTranslations("Create");
  const { entries, total, remove } = useCart(templatePackages, freeEventAt);
  const [removing, setRemoving] = useState<Draft | null>(null);

  if (!entries) {
    return (
      <div
        aria-hidden="true"
        className="h-4 w-2/3 animate-pulse rounded-ui bg-neutral-200"
      />
    );
  }
  if (entries.length === 0)
    return <p className="muted-text">{t("cartEmpty")}</p>;

  return (
    <>
      <ul className={CART_LIST}>
        {entries.map(({ draft, package: pack }) => (
          <CartRow
            key={draft.id}
            draft={draft}
            pack={pack}
            onRemove={() => setRemoving(draft)}
          />
        ))}
      </ul>
      <div className="mt-4 flex flex-col gap-3 border-t border-neutral-200 pt-3">
        <CartTotal label={tCreate("total")} amount={total} divided={false} />
        <Link href="/checkout" className={`${BTN_PRIMARY} w-full`}>
          {t("cartCheckout")}
        </Link>
      </div>
      {removing ? (
        <RemoveDraftDialog
          made={Boolean(removing.eventId)}
          onKeep={() => setRemoving(null)}
          onRemove={() => {
            const { id } = removing;
            setRemoving(null);
            void remove(id);
          }}
        />
      ) : null}
    </>
  );
}
