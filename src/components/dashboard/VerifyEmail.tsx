"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { confirmEmail } from "@/actions/email";
import { AlertRow } from "@/components/dashboard/AlertRow";
import { Toast, useToast } from "@/components/dashboard/Toast";
import {
  ALERT,
  CONTENT_WIDTH,
  DANGER_ALERT,
  SMALL_BTN_WARN,
  SMALL_BTN_WARN_SOLID,
} from "@/components/dashboard/styles";
import { problemOf, type Problem } from "@/lib/auth-problems";
import { RESEND_WAIT_SECONDS } from "@/lib/config";
import { sendVerification } from "@/lib/email-resend";
import type { Language } from "@/lib/language";

/** What the last try said: sent, not confirmed yet, or what went wrong (`Auth`'s words). */
type Said =
  { kind: "sent" } | { kind: "notYet" } | { kind: "problem"; problem: Problem };

/**
 * Sends the confirm-your-email link again, then waits `RESEND_WAIT_SECONDS`
 * before it can again. Says what happened through `onSaid`.
 */
function ResendButton({ onSaid }: { onSaid: (said: Said) => void }) {
  const t = useTranslations("VerifyEmail");
  const language = useLocale() as Language;
  const [busy, setBusy] = useState(false);
  const [waiting, setWaiting] = useState(false);

  useEffect(() => {
    if (!waiting) return;
    const timer = window.setTimeout(
      () => setWaiting(false),
      RESEND_WAIT_SECONDS * 1000,
    );
    return () => window.clearTimeout(timer);
  }, [waiting]);

  async function send() {
    setBusy(true);
    try {
      await sendVerification(language);
      setWaiting(true);
      onSaid({ kind: "sent" });
    } catch (error) {
      onSaid({ kind: "problem", problem: problemOf(error) ?? "failed" });
    }
    setBusy(false);
  }

  return (
    <button
      type="button"
      disabled={busy || waiting}
      onClick={() => void send()}
      className={SMALL_BTN_WARN_SOLID}
    >
      {t("resend")}
    </button>
  );
}

/**
 * What the last try said, in its own box under the prompt: sent in the
 * prompt's warning colours, not confirmed yet or a problem in danger's.
 */
function SaidBox({ said }: { said: Said | null }) {
  const t = useTranslations("VerifyEmail");
  const tAuth = useTranslations("Auth");
  if (!said) return null;
  return (
    <p
      role="status"
      className={`mt-2 ${said.kind === "sent" ? ALERT : DANGER_ALERT}`}
    >
      {said.kind === "problem" ? tAuth(said.problem) : t(said.kind)}
    </p>
  );
}

/**
 * Confirm-your-email in a warning box: send the link again, or "I've
 * confirmed it" when they did so on another device (Firebase is asked; once
 * confirmed, the page is read again and the box goes). What the last try said
 * shows in a box below.
 */
export function ConfirmEmailPrompt({
  title,
  className = "",
}: {
  title: string;
  className?: string;
}) {
  const t = useTranslations("VerifyEmail");
  const [said, setSaid] = useState<Said | null>(null);
  const [checking, setChecking] = useState(false);

  async function check() {
    setChecking(true);
    const result = await confirmEmail();
    if (!result.success) setSaid({ kind: "problem", problem: "failed" });
    else if (!result.data.verified) setSaid({ kind: "notYet" });
    setChecking(false);
  }

  return (
    <div className={className}>
      <div role="alert" className={`${ALERT} @container`}>
        <AlertRow title={title}>
          <ResendButton onSaid={setSaid} />
          <button
            type="button"
            disabled={checking}
            onClick={() => void check()}
            className={SMALL_BTN_WARN}
          >
            {t("confirmed")}
          </button>
        </AlertRow>
      </div>
      <SaidBox said={said} />
    </div>
  );
}

/**
 * The dashboard's reminder, above every page, until the host's email is
 * confirmed. The page bar under it pulls itself up by `--main-top`, so the gap
 * below starts with that much: from 820px the bar's own top padding is the
 * space left, on a phone 24px more.
 */
export function VerifyEmailBanner() {
  const t = useTranslations("VerifyEmail");
  return (
    <div
      id="verify-email"
      className={`mb-[calc(var(--main-top)+--spacing(6))] nav:mb-(--main-top) ${CONTENT_WIDTH.page}`}
    >
      <ConfirmEmailPrompt title={t("banner")} />
    </div>
  );
}

/** The dashboard address's mark that the email was just confirmed (`/auth/action`). */
export const EMAIL_CONFIRMED_PARAM = "emailConfirmed";

/**
 * "Email confirmed" once, after `/auth/action` sends the host here; the mark
 * leaves the address at once, so a reload or Back doesn't say it again.
 */
export function EmailConfirmedToast() {
  const t = useTranslations("AuthAction");
  const toast = useToast();
  const { show } = toast;

  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has(EMAIL_CONFIRMED_PARAM)) return;
    url.searchParams.delete(EMAIL_CONFIRMED_PARAM);
    window.history.replaceState(null, "", url);
    show(t("confirmedTitle"));
  }, [show, t]);

  return <Toast message={toast.message} tone={toast.tone} />;
}
