"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { AuthForm, type AuthMode } from "@/components/auth/AuthForm";
import { Field } from "@/components/auth/AuthShell";
import { SlugField } from "@/components/dashboard/event-editor/SlugField";
import { useSlugCheck } from "@/components/dashboard/event-editor/useSlugCheck";
import {
  BTN_PRIMARY,
  ERROR,
  INPUT,
  TEXT_LINK,
} from "@/components/dashboard/styles";
import { TITLE_MAX, TITLE_MIN } from "@/db/limits";
import { Link, useRouter } from "@/i18n/navigation";
import { EXPECTED_GUESTS_MAX } from "@/lib/config";
import { invitationLink } from "@/lib/event";
import { normalizeSlug } from "@/lib/slug";
import { dateAllowed } from "@/lib/draft";
import type { Draft, DraftDetails } from "@/types/draft";
import type { StepError } from "./useCreateDraft";
import { STEP_ACTIONS, STEP_FORM } from "./styles";
import { browserZone, tomorrowIn } from "./zone";

/** Guests invited past the most Festio takes: its words carry a link, so they are drawn apart. */
const TOO_HIGH = "tooHigh";

interface DetailsFields {
  title: string;
  date: string;
  slug: string;
  expected: string;
}

/**
 * Step 3 and Checkout, signed out: sign in, or create an account, in place,
 * under `message`. Signed in, the server reads the page again and the form
 * opens.
 */
export function SignInFirst({ message }: { message: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("sign-in");

  return (
    <div className="flex flex-col gap-4">
      <p className="body-text">{message}</p>
      <div className="max-w-[400px]">
        <AuthForm
          key={mode}
          mode={mode}
          onSignedIn={() => router.refresh()}
          onSwitch={() => setMode(mode === "sign-in" ? "sign-up" : "sign-in")}
        />
      </div>
    </div>
  );
}

/**
 * Step 2: the event's name, its date (filled from the editor's first card),
 * its link (checked as typed) and how many guests are invited, after a
 * sign-in. `error` is a refusal at Checkout that sent the host back here
 * (the link was taken meanwhile, or the date has passed), shown under its
 * field.
 */
export function DetailsStep({
  draft,
  signedIn,
  error,
  onContinue,
}: DetailsFormProps & { signedIn: boolean }) {
  const t = useTranslations("Create");
  if (!signedIn) return <SignInFirst message={t("signInFirst")} />;
  return <DetailsForm draft={draft} error={error} onContinue={onContinue} />;
}

interface DetailsFormProps {
  draft: Draft;
  error: StepError | null;
  onContinue: (details: DraftDetails, date: string) => Promise<void>;
}

function DetailsForm({ draft, error, onContinue }: DetailsFormProps) {
  const t = useTranslations("Create");
  const tEditor = useTranslations("EventEditor");
  const { details } = draft;
  const [zone] = useState(browserZone);
  const [min] = useState(() => tomorrowIn(zone, new Date()));
  const { control, register, setValue, handleSubmit, formState } =
    useForm<DetailsFields>({
      defaultValues: {
        title: details.title,
        date: draft.date,
        slug: details.slug,
        expected: details.expectedGuests ? String(details.expectedGuests) : "",
      },
    });
  const { errors, isSubmitting, isSubmitted } = formState;
  const slug = normalizeSlug(useWatch({ control, name: "slug" }));
  const date = useWatch({ control, name: "date" });
  const { slugError, slugOptions } = useSlugCheck(
    null,
    slug,
    "",
    date.slice(0, 4),
  );
  /* A refusal is for the value it came back with: a new one clears it. */
  const dateRefusal =
    error?.reason === "datePast" && date === draft.date ? error.message : null;
  const slugRefusal =
    error && error.reason !== "datePast" && slug === details.slug
      ? error.message
      : null;
  /* An empty link isn't scolded until Continue. */
  const shownSlugError =
    slug || isSubmitted ? (slugError ?? slugRefusal) : null;

  const tooHigh = errors.expected?.message === TOO_HIGH;

  const submit = handleSubmit(async (values) => {
    if (slugError) return;
    await onContinue(
      {
        title: values.title.trim(),
        slug,
        expectedGuests: Number(values.expected),
      },
      values.date,
    );
  });

  return (
    <form onSubmit={submit} noValidate className={STEP_FORM}>
      <Field
        id="create-title"
        label={tEditor("eventName")}
        error={errors.title?.message}
      >
        <input
          id="create-title"
          type="text"
          maxLength={TITLE_MAX}
          placeholder={t("titleHint")}
          aria-invalid={errors.title ? true : undefined}
          {...register("title", {
            validate: (value) => {
              const length = value.trim().length;
              if (length === 0) return tEditor("titleRequired");
              if (length < TITLE_MIN) {
                return tEditor("titleTooShort", { min: TITLE_MIN });
              }
              return true;
            },
          })}
          className={INPUT}
        />
      </Field>

      <Field
        id="create-date"
        label={t("date")}
        error={errors.date?.message ?? dateRefusal ?? undefined}
      >
        <input
          id="create-date"
          type="date"
          min={min}
          aria-invalid={errors.date || dateRefusal ? true : undefined}
          {...register("date", {
            validate: (value) =>
              dateAllowed(value, zone, new Date()) || t("dateInvalid"),
          })}
          className={`${INPUT} max-w-[220px]`}
        />
        <p className="hint-text">{t("dateHint")}</p>
      </Field>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="create-slug" className="label-caps">
          {tEditor("address")}
        </label>
        <SlugField
          input={{
            id: "create-slug",
            "aria-invalid": shownSlugError ? true : undefined,
            ...register("slug"),
          }}
          options={slugOptions}
          onPick={(option) => setValue("slug", option, { shouldDirty: true })}
          link={invitationLink({ slug: slug || "…" })}
        />
        {shownSlugError ? <p className={ERROR}>{shownSlugError}</p> : null}
        <p className="hint-text">{t("linkHint")}</p>
      </div>

      <Field
        id="create-expected"
        label={tEditor("readExpectedLabel")}
        /* Too many has a link in its words: drawn below instead. */
        error={tooHigh ? undefined : errors.expected?.message}
      >
        <input
          id="create-expected"
          type="number"
          min={1}
          max={EXPECTED_GUESTS_MAX}
          step={1}
          inputMode="numeric"
          aria-invalid={errors.expected ? true : undefined}
          {...register("expected", {
            validate: (value) => {
              const count = Number(value);
              if (!Number.isInteger(count) || count < 1) {
                return tEditor("expectedRequired");
              }
              return count <= EXPECTED_GUESTS_MAX || TOO_HIGH;
            },
          })}
          className={`${INPUT} max-w-[140px]`}
        />
        {tooHigh ? (
          <p className={ERROR}>
            {tEditor.rich("expectedTooHigh", {
              max: EXPECTED_GUESTS_MAX,
              link: (chunks) => (
                <Link href="/contact" className={TEXT_LINK}>
                  {chunks}
                </Link>
              ),
            })}
          </p>
        ) : null}
        <p className="hint-text">{tEditor("expectedHint")}</p>
      </Field>

      <div className={STEP_ACTIONS}>
        <button type="submit" disabled={isSubmitting} className={BTN_PRIMARY}>
          {t("continue")}
        </button>
      </div>
    </form>
  );
}
