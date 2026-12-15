"use client";

import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type UserCredential,
} from "firebase/auth";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { startSession } from "@/actions/auth";
import {
  ALERT,
  LINK_TEXT,
  BTN_GHOST_LIGHT,
  BTN_PRIMARY,
  ERROR,
  INPUT,
} from "@/components/dashboard/styles";
import { AuthTitle, Field } from "@/components/auth/AuthShell";
import { ForgotPassword } from "@/components/auth/ForgotPassword";
import { TermsBox } from "@/components/auth/TermsBox";
import { ACCOUNT_PASSWORD_MIN, HOST_NAME_MAX } from "@/db/limits";
import { Link, useRouter } from "@/i18n/navigation";
import { ACCOUNT_EXITS, leaveAccount } from "@/lib/account-exit";
import { EMAIL_PATTERN, problemOf, type Problem } from "@/lib/auth-problems";
import { sendVerificationTo } from "@/lib/email-actions";
import { clientAuth } from "@/lib/firebase-client";
import type { Language } from "@/lib/language";

export type AuthMode = "sign-in" | "sign-up";

interface AuthFields {
  name: string;
  email: string;
  password: string;
  terms: boolean;
}

/**
 * Sign in or sign up, by email and password or with Google. The browser
 * signs in with Firebase; the server turns that into the session and, for
 * a new host, the `users` card. Then the dashboard, or `onSignedIn` when
 * the form sits inside another page (Create's details step), which also
 * passes `onSwitch` so the other mode opens in place, not on its own page.
 */
export function AuthForm({
  mode,
  onSignedIn,
  onSwitch,
}: {
  mode: AuthMode;
  onSignedIn?: () => void;
  onSwitch?: () => void;
}) {
  const t = useTranslations("Auth");
  const tError = useTranslations("SaveErrors");
  const language = useLocale() as Language;
  const router = useRouter();
  const signUp = mode === "sign-up";
  /* Sent here by an account deletion that stopped halfway: what happens next. */
  const unfinished = useSearchParams().has(ACCOUNT_EXITS.unfinished.mark);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [busy, setBusy] = useState(false);
  /* A Google sign-in with no account yet, waiting for the Terms. */
  const [waiting, setWaiting] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);
  /* Sign-in only: the form swapped for "send me a reset link". */
  const [forgot, setForgot] = useState(false);
  /* The card's title follows the view: sign in, sign up or the reset link. */
  const titleText = forgot
    ? t("forgotTitle")
    : signUp
      ? t("signUpTitle")
      : t("signInTitle");
  /* Inside another page, under its own title: a card's size. */
  const title = onSignedIn ? (
    <h3 className="mb-4 card-title">{titleText}</h3>
  ) : (
    <AuthTitle>{titleText}</AuthTitle>
  );
  const { register, handleSubmit, trigger, getValues, formState } =
    useForm<AuthFields>({
      defaultValues: { name: "", email: "", password: "", terms: false },
    });
  const { errors } = formState;

  /**
   * Runs one sign-in try with the buttons locked; they unlock unless it ended
   * in navigating away. Any throw (Firebase, or the action's call) is shown.
   */
  async function run(task: () => Promise<boolean>) {
    setProblem(null);
    setBusy(true);
    let leaving = false;
    try {
      leaving = await task();
    } catch (error) {
      setProblem(problemOf(error));
    }
    if (!leaving) setBusy(false);
  }

  /** Hands the sign-in to the server; true when the dashboard is opening. */
  async function finish(
    idToken: string,
    acceptedTerms: boolean,
    name?: string,
  ): Promise<boolean> {
    const result = await startSession({
      idToken,
      language,
      acceptedTerms,
      name,
    });
    if (result.success) {
      await signOut(clientAuth());
      if (onSignedIn) onSignedIn();
      else router.replace("/dashboard");
      return true;
    }
    /* An account marked for deletion: signing in finished it (or stopped again). A full load, so nothing of it stays in the tab. */
    if (result.error === "deleted" || result.error === "unfinished") {
      await signOut(clientAuth());
      leaveAccount(result.error, language);
      return true;
    }
    /* "stale": the sign-in is too old to trust (a Terms step left open), so start over. */
    setWaiting(result.error === "terms" ? idToken : null);
    if (result.error === "stale") setAccepted(false);
    if (result.error !== "terms") {
      setProblem(result.error === "stale" ? "again" : "failed");
    }
    return false;
  }

  function attempt(signIn: () => Promise<UserCredential>, name?: string) {
    return run(async () => {
      const { user } = await signIn();
      return finish(
        await user.getIdToken(),
        signUp && getValues("terms"),
        name,
      );
    });
  }

  /*
   * A new login keeps the typed name too, so if the session fails now, the
   * card made at a later sign-in still gets it, not the email's first part.
   */
  async function createAccount(name: string, email: string, password: string) {
    const credential = await createUserWithEmailAndPassword(
      clientAuth(),
      email,
      password,
    );
    await updateProfile(credential.user, { displayName: name.trim() });
    /* A failed send doesn't stop the sign-up: the dashboard's banner sends it again. */
    await sendVerificationTo(credential.user, language).catch(() => {});
    return credential;
  }

  const submit = handleSubmit(({ name, email, password }) =>
    attempt(
      () =>
        signUp
          ? createAccount(name, email, password)
          : signInWithEmailAndPassword(clientAuth(), email, password),
      signUp ? name : undefined,
    ),
  );

  async function google() {
    /* Signing up takes the Terms first, whichever way. */
    if (signUp && !(await trigger("terms"))) return;
    await attempt(() =>
      signInWithPopup(clientAuth(), new GoogleAuthProvider()),
    );
  }

  if (forgot) {
    return (
      <>
        {title}
        <ForgotPassword
          email={getValues("email")}
          onBack={() => setForgot(false)}
        />
      </>
    );
  }

  if (waiting) {
    return (
      <>
        {title}
        <div className="flex flex-col gap-4">
          <p className="body-text">{t("termsStep")}</p>
          <TermsBox
            checked={accepted}
            onChange={(control) => setAccepted(control.target.checked)}
          >
            {t("terms")}
          </TermsBox>
          {problem ? <p className={ERROR}>{t(problem)}</p> : null}
          <button
            type="button"
            disabled={!accepted || busy}
            onClick={() => void run(() => finish(waiting, true))}
            className={BTN_PRIMARY}
          >
            {t("createAccount")}
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      {title}
      <div className="flex flex-col gap-5">
        {unfinished ? (
          <p role="status" className={ALERT}>
            {tError("unfinished")}
          </p>
        ) : null}
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          {signUp ? (
            <Field
              id="auth-name"
              label={t("name")}
              error={errors.name?.message}
            >
              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                maxLength={HOST_NAME_MAX}
                aria-invalid={errors.name ? true : undefined}
                {...register("name", {
                  validate: (value) => value.trim() !== "" || t("nameRequired"),
                })}
                className={INPUT}
              />
            </Field>
          ) : null}

          <Field
            id="auth-email"
            label={t("email")}
            error={errors.email?.message}
          >
            <input
              id="auth-email"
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

          <Field
            id="auth-password"
            label={t("password")}
            error={errors.password?.message}
          >
            <input
              id="auth-password"
              type="password"
              autoComplete={signUp ? "new-password" : "current-password"}
              aria-invalid={errors.password ? true : undefined}
              {...register("password", {
                required: t("passwordRequired"),
                ...(signUp && {
                  minLength: {
                    value: ACCOUNT_PASSWORD_MIN,
                    message: t("passwordShort", { min: ACCOUNT_PASSWORD_MIN }),
                  },
                }),
              })}
              className={INPUT}
            />
            {signUp ? null : (
              <button
                type="button"
                onClick={() => setForgot(true)}
                className={`self-end ${LINK_TEXT}`}
              >
                {t("forgot")}
              </button>
            )}
          </Field>

          {signUp ? (
            <div className="flex flex-col gap-1.5">
              <TermsBox
                {...register("terms", { required: t("termsRequired") })}
              >
                {t("terms")}
              </TermsBox>
              {errors.terms ? (
                <p className={ERROR}>{errors.terms.message}</p>
              ) : null}
            </div>
          ) : null}

          {problem ? (
            <p role="alert" className={ERROR}>
              {t(problem)}
            </p>
          ) : null}

          <button type="submit" disabled={busy} className={BTN_PRIMARY}>
            {signUp ? t("createAccount") : t("signIn")}
          </button>
        </form>

        <div className="flex items-center gap-3 hint-text text-neutral-700">
          <span className="h-px flex-1 bg-neutral-300" />
          {t("or")}
          <span className="h-px flex-1 bg-neutral-300" />
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={() => void google()}
          className={BTN_GHOST_LIGHT}
        >
          {t("google")}
        </button>

        <p className="text-center meta-text">
          {signUp ? t("haveAccount") : t("noAccount")}{" "}
          {onSwitch ? (
            <button type="button" onClick={onSwitch} className={LINK_TEXT}>
              {signUp ? t("toSignIn") : t("toSignUp")}
            </button>
          ) : (
            <Link href={signUp ? "/sign-in" : "/sign-up"} className={LINK_TEXT}>
              {signUp ? t("toSignIn") : t("toSignUp")}
            </Link>
          )}
        </p>
      </div>
    </>
  );
}
