"use client";

import { useState } from "react";
import { cartPackages, cartTotal, draftReady, type CartItem } from "@/lib/cart";
import { FREE_EVENT_ZONE } from "@/lib/config";
import { freeEventUsed } from "@/lib/free-event";
import type { PackageId } from "@/types/dashboard";
import type { CreateTemplate, Draft } from "@/types/draft";
import { useDrafts } from "./useDrafts";

/** One event in the cart and what it is bought as. */
export interface CartEntry {
  draft: Draft;
  package: PackageId;
}

/** Each template's package by id, from what Create's pages send of them. */
export function packagesOf(
  templates: Record<string, CreateTemplate>,
): Record<string, PackageId> {
  return Object.fromEntries(
    Object.values(templates).map((each) => [each.id, each.package]),
  );
}

/** A draft not in the cart yet joins it after all the rest. */
const LAST_IN_LINE = Number.MAX_SAFE_INTEGER;

/** A draft in the cart as the price needs it. */
function itemOf(
  draft: Draft,
  packages: Record<string, PackageId>,
): CartItem | null {
  const templatePackage = draft.templateId
    ? packages[draft.templateId]
    : undefined;
  if (!templatePackage) return null;
  return {
    id: draft.id,
    templatePackage,
    readyAt: draft.readyAt ?? draft.createdAt,
    made: Boolean(draft.eventId),
  };
}

/**
 * The cart, read in the browser: the drafts with every detail done (a
 * template since removed leaves its draft out), each with what it is
 * bought as (`cartPackages`), and the total. `packageFor` prices a draft
 * as if it joined the cart now: Create's notice and its In your cart step.
 */
export function useCart(
  templatePackages: Record<string, PackageId>,
  freeEventAt: number | null,
) {
  const { drafts, remove } = useDrafts();
  const [now] = useState(() => new Date());
  const freeAvailable = !freeEventUsed(
    freeEventAt === null ? undefined : new Date(freeEventAt),
    now,
    FREE_EVENT_ZONE,
  );

  const ready = (drafts ?? []).filter(draftReady);
  const items = ready
    .map((draft) => itemOf(draft, templatePackages))
    .filter((item) => item !== null);
  const packages = cartPackages(items, freeAvailable);
  const entries: CartEntry[] = ready
    .filter((draft) => draft.id in packages)
    .map((draft) => ({ draft, package: packages[draft.id] }));

  /** `draft` priced in the cart as `templatePackage`, the rest as they are; not in it yet: last in line. */
  function priceAs(draft: Draft, templatePackage: PackageId): PackageId {
    const others = items.filter((item) => item.id !== draft.id);
    const own: CartItem = {
      id: draft.id,
      templatePackage,
      readyAt: draft.readyAt ?? LAST_IN_LINE,
      made: Boolean(draft.eventId),
    };
    return cartPackages([...others, own], freeAvailable)[draft.id];
  }

  function packageFor(draft: Draft): PackageId | null {
    const templatePackage = draft.templateId
      ? templatePackages[draft.templateId]
      : undefined;
    return templatePackage ? priceAs(draft, templatePackage) : null;
  }

  /**
   * What a free template would cost `draft`, by the same rule: Free while
   * this year's free event is open to it, else Standard. Step 2's Free box,
   * before a template is picked.
   */
  function freeTemplateFor(draft: Draft): PackageId {
    return priceAs(draft, "free");
  }

  return {
    /** Null while the browser is read. */
    entries: drafts ? entries : null,
    total: cartTotal(entries.map((entry) => entry.package)),
    freeAvailable,
    packageFor,
    freeTemplateFor,
    remove,
  };
}
