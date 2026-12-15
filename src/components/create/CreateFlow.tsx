"use client";

import { useLocale, useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";
import { Toast } from "@/components/dashboard/Toast";
import { ALERT } from "@/components/dashboard/styles";
import { FREE_EVENT_ZONE } from "@/lib/config";
import { dateAllowed, draftStep } from "@/lib/draft";
import { formatDay, invitationLink } from "@/lib/event";
import { nextFreeDate } from "@/lib/free-event";
import { LANGUAGE_NAMES, type Language } from "@/lib/language";
import { PACKAGES } from "@/lib/packages";
import type { PackageId } from "@/types/dashboard";
import type { CreateStep, CreateTemplate } from "@/types/draft";
import { DetailsStep } from "./DetailsStep";
import { InCartStep } from "./InCartStep";
import { InvitationStep } from "./InvitationStep";
import { StepRow, type StepState } from "./StepRow";
import { STEP_LIST } from "./styles";
import { packagesOf, useCart } from "./useCart";
import { useCreateDraft, type CreateStart } from "./useCreateDraft";
import { WhenStep } from "./WhenStep";
import { browserZone } from "./zone";

const STEPS: readonly CreateStep[] = [
  "when",
  "invitation",
  "details",
  "checkout",
];

/**
 * Create's steps for one draft, read in the browser (drafts never reach the
 * server): `?draft=`, else the one unfinished event (`useCreateDraft`). The
 * open step is the first one not answered (`draftStep`), or the one Change
 * reopened. Once the details are done the event is in the cart; Checkout is
 * the cart's own page.
 */
export function CreateFlow({
  start,
  signedIn,
  freeEventAt,
  templates,
  pictures,
}: {
  start: CreateStart;
  signedIn: boolean;
  /** When the host last used the free event, milliseconds; null = never. */
  freeEventAt: number | null;
  templates: Record<string, CreateTemplate>;
  /** Each template's small picture, drawn on the server. */
  pictures: Record<string, ReactNode>;
}) {
  const t = useTranslations("Create");
  const tPackages = useTranslations("Packages");
  const language = useLocale() as Language;
  const [now] = useState(() => new Date());
  const [zone] = useState(browserZone);
  const cart = useCart(packagesOf(templates), freeEventAt);
  const preset = start.templateId ? templates[start.templateId] : undefined;
  const {
    loaded,
    draft,
    notice,
    opened,
    stepError,
    toast,
    reopen,
    saveWhen,
    saveInvitation,
    saveDetails,
  } = useCreateDraft(start, preset?.id);

  if (!loaded) return <StepsSkeleton />;

  const template = draft?.templateId
    ? (templates[draft.templateId] ?? null)
    : null;
  /* Made at Checkout already: what the event was made with stays. */
  const made = Boolean(draft?.eventId);
  /* Back on or after its day: step 1 first, the rest kept for after. */
  const datePassed = Boolean(
    draft && !made && !dateAllowed(draft.date, zone, now),
  );
  const computed = datePassed ? "when" : draftStep(draft, template, signedIn);
  const open = opened ?? computed;

  function stateOf(step: CreateStep): StepState {
    if (step === open) return "open";
    return STEPS.indexOf(step) < STEPS.indexOf(computed) ? "done" : "later";
  }

  function errorFor(step: CreateStep): string | null {
    return stepError?.step === step ? stepError.message : null;
  }

  const whenSummary = draft ? (
    <SummaryLines
      lines={[formatDay(draft.date, language), LANGUAGE_NAMES[draft.language]]}
    />
  ) : null;
  const details = draft?.details;
  const detailsSummary = details ? (
    <SummaryLines
      lines={[
        details.title,
        invitationLink(details),
        t("guestsCount", { count: details.expectedGuests ?? 0 }),
      ]}
    />
  ) : null;
  const picture = template ? pictures[template.id] : null;

  /* What it is bought as in the cart; on a free template, Standard says why. */
  const pack: PackageId | null =
    draft && template ? cart.packageFor(draft) : null;
  const raised = template?.package === "free" && pack === "standard";
  const standard = tPackages("price", { amount: PACKAGES.standard.price });
  const nextFree = formatDay(nextFreeDate(now, FREE_EVENT_ZONE), language);
  const priceNotice = !raised
    ? null
    : cart.freeAvailable
      ? t("standardInstead", { price: standard })
      : t("standardFreeUsed", { price: standard, date: nextFree });
  /* Before a template is picked: the Free box says when the free event is taken. */
  const freeNote =
    !draft || draft.templateId || cart.freeTemplateFor(draft) === "free"
      ? null
      : cart.freeAvailable
        ? t("freeInCart", { price: standard })
        : t("freeUsed", { price: standard, date: nextFree });

  return (
    <>
      {notice ? (
        <p role="status" className={`mb-4 ${ALERT}`}>
          {t(notice)}
        </p>
      ) : null}
      <ol className={STEP_LIST}>
        <StepRow
          number={1}
          title={t("stepWhen")}
          state={stateOf("when")}
          summary={whenSummary}
          onChange={made ? undefined : () => reopen("when")}
        >
          <WhenStep
            date={draft?.date ?? ""}
            language={draft?.language ?? language}
            error={
              errorFor("when") ?? (datePassed ? t("datePassedPick") : null)
            }
            onContinue={saveWhen}
          />
        </StepRow>
        <StepRow
          number={2}
          title={t("stepInvitation")}
          state={stateOf("invitation")}
          summary={
            draft ? (
              <div className="w-full">
                <InvitationStep
                  draft={draft}
                  template={template}
                  picture={picture}
                  pack={pack}
                  locked
                />
              </div>
            ) : null
          }
          onChange={made ? undefined : () => reopen("invitation")}
          later={t("laterInvitation")}
        >
          {draft ? (
            <InvitationStep
              draft={draft}
              template={template}
              picture={picture}
              pack={pack}
              notice={priceNotice}
              freeNote={freeNote}
              onContinue={saveInvitation}
            />
          ) : null}
        </StepRow>
        <StepRow
          number={3}
          title={t("stepDetails")}
          state={stateOf("details")}
          summary={detailsSummary}
          onChange={made ? undefined : () => reopen("details")}
          later={t("laterDetails")}
        >
          {draft ? (
            <DetailsStep
              draft={draft}
              signedIn={signedIn}
              error={errorFor("details")}
              onContinue={saveDetails}
            />
          ) : null}
        </StepRow>
        <StepRow
          number={4}
          title={t("stepCheckout")}
          state={stateOf("checkout")}
          later={t("laterCheckout")}
        >
          {draft && template && pack ? (
            <InCartStep
              draft={draft}
              template={template}
              picture={picture}
              pack={pack}
              notice={priceNotice}
              cart={{ count: cart.entries?.length ?? 0, total: cart.total }}
            />
          ) : null}
        </StepRow>
        <StepRow
          number={5}
          title={t("stepSetup")}
          state="later"
          later={t("laterSetup")}
        />
      </ol>
      <Toast message={toast.message} tone={toast.tone} />
    </>
  );
}

/** The steps' places while the draft is read. */
function StepsSkeleton() {
  return (
    <ol aria-hidden="true" className={STEP_LIST}>
      {STEPS.map((step) => (
        <li
          key={step}
          className="h-[72px] animate-pulse rounded-ui border border-neutral-200 bg-neutral-150"
        />
      ))}
    </ol>
  );
}

/** A done step's answer, one fact a line: long names and links never run into each other. */
function SummaryLines({ lines }: { lines: string[] }) {
  return (
    <span className="flex max-w-full flex-col gap-0.5">
      {lines.map((line, index) => (
        <span key={index} className="break-words">
          {line}
        </span>
      ))}
    </span>
  );
}
