"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Field } from "@/components/auth/AuthShell";
import { Select } from "@/components/dashboard/event-editor/Select";
import { BTN_PRIMARY, INPUT } from "@/components/dashboard/styles";
import { dateAllowed } from "@/lib/draft";
import { LANGUAGE_NAMES, LANGUAGES, type Language } from "@/lib/language";
import { STEP_ACTIONS, STEP_FORM } from "./styles";
import { browserZone, tomorrowIn } from "./zone";

interface WhenFields {
  date: string;
  language: Language;
}

/**
 * The draft editor's first card: the event's date, after today on the
 * browser's clock (the server checks it again at Checkout), and the
 * invitation's language, the site's to start with. `onContinue` keeps them.
 */
export function WhenStep({
  date,
  language,
  onContinue,
}: {
  date: string;
  language: Language;
  onContinue: (date: string, language: Language) => Promise<void>;
}) {
  const t = useTranslations("Create");
  const tEditor = useTranslations("EventEditor");
  const [zone] = useState(browserZone);
  const [min] = useState(() => tomorrowIn(zone, new Date()));
  const { register, handleSubmit, formState } = useForm<WhenFields>({
    defaultValues: { date, language },
  });
  const { errors, isSubmitting } = formState;

  const submit = handleSubmit((values) =>
    onContinue(values.date, values.language),
  );

  return (
    <form onSubmit={submit} noValidate className={STEP_FORM}>
      <Field id="create-date" label={t("date")} error={errors.date?.message}>
        <input
          id="create-date"
          type="date"
          min={min}
          aria-invalid={errors.date ? true : undefined}
          {...register("date", {
            validate: (value) =>
              dateAllowed(value, zone, new Date()) || t("dateInvalid"),
          })}
          className={`${INPUT} max-w-[220px]`}
        />
        <p className="hint-text">{t("dateHint")}</p>
      </Field>

      <Field id="create-language" label={tEditor("language")}>
        <div className="max-w-[220px]">
          <Select id="create-language" {...register("language")}>
            {LANGUAGES.map((code) => (
              <option key={code} value={code}>
                {LANGUAGE_NAMES[code]}
              </option>
            ))}
          </Select>
        </div>
        <p className="hint-text">{t("languageHint")}</p>
      </Field>

      <div className={STEP_ACTIONS}>
        <button type="submit" disabled={isSubmitting} className={BTN_PRIMARY}>
          {t("continue")}
        </button>
      </div>
    </form>
  );
}
