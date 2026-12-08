"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  BTN_PRIMARY,
  ERROR,
  INPUT,
  LINK_TEXT,
} from "@/components/dashboard/styles";
import { Field } from "@/components/auth/AuthShell";
import { EMAIL_PATTERN, problemOf, type Problem } from "@/lib/auth-problems";
import { sendReset } from "@/lib/email-actions";
import type { Language } from "@/lib/language";

/**
 * Sends a reset-password link. Sent or not, it says the same, so nobody can
 * use it to learn whether an email has an account.
 */
export function ForgotPassword({
  email,
  onBack,
}: {
  /** What the sign-in form had typed, as the start. */
  email: string;
  onBack: () => void;
}) {
  const t = useTranslations("Auth");
  const language = useLocale() as Language;
  const [sent, setSent] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const { register, handleSubmit, formState } = useForm<{ email: string }>({
    defaultValues: { email },
  });
  const { errors, isSubmitting } = formState;

  const send = handleSubmit(async (fields) => {
    setProblem(null);
    try {
      await sendReset(fields.email, language);
      setSent(true);
    } catch (error) {
      const found = problemOf(error);
      setProblem(found === "tooMany" || found === "offline" ? found : "failed");
    }
  });

  return (
    <div className="flex flex-col gap-4">
      {sent ? (
        <p role="status" className="body-text">
          {t("resetSent")}
        </p>
      ) : (
        <form onSubmit={send} noValidate className="flex flex-col gap-4">
          <p className="text-justify body-text">{t("resetIntro")}</p>
          <Field
            id="reset-email"
            label={t("email")}
            error={errors.email?.message}
          >
            <input
              id="reset-email"
              type="email"
              autoComplete="email"
              aria-invalid={errors.email ? true : undefined}
              {...register("email", {
                pattern: { value: EMAIL_PATTERN, message: t("emailInvalid") },
                required: t("emailInvalid"),
              })}
              className={INPUT}
            />
          </Field>
          {problem ? (
            <p role="alert" className={ERROR}>
              {t(problem)}
            </p>
          ) : null}
          <button type="submit" disabled={isSubmitting} className={BTN_PRIMARY}>
            {t("resetSend")}
          </button>
        </form>
      )}
      <button
        type="button"
        onClick={onBack}
        className={`self-center ${LINK_TEXT}`}
      >
        {t("backToSignIn")}
      </button>
    </div>
  );
}
