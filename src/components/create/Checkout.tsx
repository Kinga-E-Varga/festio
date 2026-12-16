"use client";

import { useLocale, useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";
import { TermsBox } from "@/components/auth/TermsBox";
import { Dialog, DialogActions } from "@/components/dashboard/Dialog";
import { Icon } from "@/components/icons";
import {
  ALERT,
  BTN_GHOST_LIGHT,
  BTN_PRIMARY,
  CART_LIST,
  PAGE_BOX,
  TEXT_LINK,
} from "@/components/dashboard/styles";
import { CREATED_PARAM } from "@/components/dashboard/EventCreatedToast";
import { Toast, useToast } from "@/components/dashboard/Toast";
import { ConfirmEmailPrompt } from "@/components/dashboard/VerifyEmail";
import type { SaveError } from "@/db/writes/save";
import { Link, useRouter } from "@/i18n/navigation";
import { FREE_EVENT_ZONE, GUEST_DATA_RETENTION_DAYS } from "@/lib/config";
import { formatDay } from "@/lib/event";
import { freePeriodStart, nextFreeDate } from "@/lib/free-event";
import type { Language } from "@/lib/language";
import type { CreateTemplate, Draft } from "@/types/draft";
import { SignInFirst } from "./DetailsStep";
import { finishDraft } from "./finish-draft";
import { REOPENS, fixFor } from "./links";
import { CartRow, CartTotal, RemoveDraftDialog } from "./CartRow";
import { STEP_ACTIONS, STEP_FORM, TERMS_PANEL, TERMS_POINT } from "./styles";
import { packagesOf, useCart, type CartEntry } from "./useCart";
import { browserZone } from "./zone";

interface CheckoutProps {
  signedIn: boolean;
  emailVerified: boolean;
  /** When the host last used the free event, milliseconds; null = never. */
  freeEventAt: number | null;
  templates: Record<string, CreateTemplate>;
  /** Each template's small picture, drawn on the server. */
  pictures: Record<string, ReactNode>;
}

/**
 * The cart's checkout, read in the browser: each event ready to check out
 * with what it is bought as, the total, then (signed in, email confirmed)
 * the Terms tick and Pay, which for now only says payments are coming soon.
 * A cart that costs nothing holds the year's Free event: Create my event
 * makes it (`finishDraft`) and opens its Overview.
 */
export function Checkout(props: CheckoutProps) {
  const t = useTranslations("Create");
  const cart = useCart(packagesOf(props.templates), props.freeEventAt);

  if (!cart.entries) {
    return (
      <div
        aria-hidden="true"
        className="h-40 animate-pulse rounded-ui border border-neutral-200 bg-neutral-150"
      />
    );
  }
  if (cart.entries.length === 0) {
    return (
      <div className={`${PAGE_BOX} ${STEP_FORM}`}>
        <p className="body-text">{t("checkoutEmpty")}</p>
        <div className={STEP_ACTIONS}>
          <Link href="/create" className={BTN_PRIMARY}>
            {t("title")}
          </Link>
        </div>
      </div>
    );
  }
  if (!props.signedIn) {
    return (
      <div className={PAGE_BOX}>
        <SignInFirst message={t("checkoutSignIn")} />
      </div>
    );
  }
  return (
    <Order
      {...props}
      entries={cart.entries}
      total={cart.total}
      remove={cart.remove}
    />
  );
}

/** The order itself: the events, the total and the way to pay. */
function Order({
  emailVerified,
  templates,
  pictures,
  entries,
  total,
  remove,
}: CheckoutProps & {
  entries: CartEntry[];
  total: number;
  remove: (id: string) => Promise<void>;
}) {
  const t = useTranslations("Create");
  const tVerify = useTranslations("VerifyEmail");
  const tError = useTranslations("SaveErrors");
  const tPackages = useTranslations("Packages");
  const language = useLocale() as Language;
  const router = useRouter();
  const toast = useToast();
  const [zone] = useState(browserZone);
  const [now] = useState(() => new Date());
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [soon, setSoon] = useState(false);
  const [removing, setRemoving] = useState<Draft | null>(null);

  /*
   * Made already at a try that stopped half way (only the Free event ever
   * is): finished first, whatever else is in the cart; its Terms were
   * ticked then. Else nothing to pay: the year's Free event, alone.
   */
  const made = entries.find((entry) => entry.draft.eventId);
  const free = made ?? (total === 0 ? entries[0] : null);
  const resuming = Boolean(made);

  /** A refusal's way out: the step that fixes it, or a toast. */
  function refused(error: SaveError, draft: Draft) {
    if (REOPENS[error]) {
      router.push(fixFor(draft.id, error));
      return;
    }
    /* Used meanwhile, or the email found unconfirmed: the page reads the host again. */
    if (error === "freeUsed" || error === "unverified") router.refresh();
    toast.show(tError(error), "error");
  }

  async function takeFree(draft: Draft) {
    setBusy(true);
    let leaving = false;
    try {
      const result = await finishDraft(draft, zone);
      if ("eventId" in result) {
        leaving = true;
        router.push(`/dashboard/events/${result.eventId}?${CREATED_PARAM}`);
      } else {
        refused(result.error, result.draft);
      }
    } catch {
      toast.show(tError("failed"), "error");
    } finally {
      if (!leaving) setBusy(false);
    }
  }

  return (
    <div className={`${PAGE_BOX} ${STEP_FORM}`}>
      <ul className={CART_LIST}>
        {entries.map(({ draft, package: pack }) => (
          <CartRow
            key={draft.id}
            draft={draft}
            pack={pack}
            look={
              draft.templateId && templates[draft.templateId]
                ? {
                    picture: pictures[draft.templateId],
                    kind: templates[draft.templateId].type,
                  }
                : undefined
            }
            note={
              pack === "free" && !draft.eventId ? (
                <p role="status" className={`w-full ${ALERT}`}>
                  {t("freeNote", {
                    year: freePeriodStart(now, FREE_EVENT_ZONE).slice(0, 4),
                    date: formatDay(
                      nextFreeDate(now, FREE_EVENT_ZONE),
                      language,
                    ),
                  })}
                </p>
              ) : undefined
            }
            onRemove={() => setRemoving(draft)}
          />
        ))}
      </ul>

      <CartTotal label={t("total")} amount={total} />

      {!emailVerified ? (
        <ConfirmEmailPrompt title={tVerify("banner")} />
      ) : (
        <>
          {resuming ? null : (
            <div className={TERMS_PANEL}>
              <TermsPoints />
              <div className="border-t border-neutral-300 pt-3">
                <TermsBox
                  checked={accepted}
                  onChange={(control) => setAccepted(control.target.checked)}
                >
                  {t.rich("termsTick", {
                    link: (chunks) => (
                      /* A new tab: the order stays as it is. */
                      <Link
                        href="/legal/terms"
                        target="_blank"
                        rel="noopener"
                        className={TEXT_LINK}
                      >
                        {chunks}
                      </Link>
                    ),
                  })}
                </TermsBox>
              </div>
            </div>
          )}
          <div className={STEP_ACTIONS}>
            {free ? (
              <button
                type="button"
                disabled={(!accepted && !resuming) || busy}
                onClick={() => void takeFree(free.draft)}
                className={BTN_PRIMARY}
              >
                {busy ? t("saving") : t(resuming ? "finishSaving" : "useFree")}
              </button>
            ) : (
              /* Paying isn't open yet: the press says so ("coming soon"). */
              <button
                type="button"
                disabled={!accepted}
                onClick={() => setSoon(true)}
                className={BTN_PRIMARY}
              >
                {t("payTotal", {
                  price: tPackages("price", { amount: total }),
                })}
              </button>
            )}
          </div>
        </>
      )}

      {soon ? (
        <Dialog title={t("paySoonTitle")} onDismiss={() => setSoon(false)}>
          <p className="body-text">{t("paySoonBody")}</p>
          <DialogActions>
            <button
              type="button"
              onClick={() => setSoon(false)}
              className={BTN_GHOST_LIGHT}
            >
              {t("close")}
            </button>
          </DialogActions>
        </Dialog>
      ) : null}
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
      <Toast message={toast.message} tone={toast.tone} />
    </div>
  );
}

/**
 * The Terms' main points, read before the tick: the Overview's Data and
 * privacy box in its own words, each row with its icon.
 */
function TermsPoints() {
  const t = useTranslations("Create");
  const tEvent = useTranslations("Event");
  const tEditor = useTranslations("EventEditor");
  const points = [
    {
      icon: "shield",
      title: tEditor("controllerTitle"),
      body: t.rich("controller", {
        link: (chunks) => (
          /* A new tab: the order stays as it is. */
          <Link
            href="/legal/terms"
            target="_blank"
            rel="noopener"
            className={TEXT_LINK}
          >
            {chunks}
          </Link>
        ),
      }),
    },
    { icon: "guests", title: tEditor("toldTitle"), body: tEditor("told") },
    {
      icon: "clock",
      title: t("deletedTitle"),
      body: t("deletedBody", { days: GUEST_DATA_RETENTION_DAYS }),
    },
  ] as const;
  return (
    <>
      <p className="item-face text-neutral-900">{tEvent("dataPrivacy")}</p>
      <ul className="flex flex-col gap-3">
        {points.map((point) => (
          <li key={point.icon} className={TERMS_POINT}>
            <Icon
              name={point.icon}
              className="mt-px size-4 shrink-0 text-accent-700"
              strokeWidth={1.75}
            />
            <span>
              <b className="block font-semibold text-accent-700">
                {point.title}
              </b>
              {point.body}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}
