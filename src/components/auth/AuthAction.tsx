"use client";

import {
  applyActionCode,
  checkActionCode,
  confirmPasswordReset,
  verifyPasswordResetCode,
} from "firebase/auth";
import { useTranslations } from "next-intl";
import { useEffect, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { confirmEmail } from "@/actions/email";
import { AuthTitle, Field } from "@/components/auth/AuthShell";
import { BTN_PRIMARY, ERROR, INPUT } from "@/components/dashboard/styles";
import { ACCOUNT_PASSWORD_MIN } from "@/db/limits";
import { EMAIL_CONFIRMED_PARAM } from "@/components/dashboard/VerifyEmail";
import { Link, useRouter } from "@/i18n/navigation";
import { linkProblemOf, type Problem } from "@/lib/auth-problems";
import { clientAuth } from "@/lib/firebase-client";

/** The two email links Festio's page handles. */
export type ActionMode = "verifyEmail" | "resetPassword";

/**
 * A card's button at its foot. On a card of a title, a line and a button,
 * 12px (20px from 640px) above it as under the title: the column's gap plus
 * this. Under a form, the space the sign-in pages leave under their title.
 */
const CARD_BTN = `sm:mt-2 ${BTN_PRIMARY}`;
const FORM_BTN = `mt-2 sm:mt-4 ${BTN_PRIMARY}`;

/**
 * One state of the card, its `data-state` too (the page tests read it). A
 * `form` keeps the sign-in pages' space under the title; a line, less.
 */
function Card({
  state,
  title,
  form = false,
  children,
}: {
  state: string;
  title: string;
  form?: boolean;
  children: ReactNode;
}) {
  return (
    <div data-state={state}>
      <AuthTitle compact={!form}>{title}</AuthTitle>
      <div className={`flex flex-col ${form ? "gap-4" : "gap-3"}`}>
        {children}
      </div>
    </div>
  );
}

/** A card's line under its title. */
function CardText({ children }: { children: ReactNode }) {
  return <p className="text-justify body-text">{children}</p>;
}

/** An email link's error: the expired card, or the problem in words. */
function onLinkError(
  error: unknown,
  expire: () => void,
  say: (problem: Problem) => void,
) {
  const found = linkProblemOf(error);
  if (found === "expired") expire();
  else say(found);
}

/** A link that can't be used: expired, used, cut short or unknown. */
export function ExpiredCard() {
  const t = useTranslations("AuthAction");
  return (
    <Card state="expired" title={t("expiredTitle")}>
      <CardText>{t("expiredText")}</CardText>
      <Link href="/sign-in" className={CARD_BTN}>
        {t("toSignIn")}
      </Link>
    </Card>
  );
}

/** Where to go once done: the dashboard when signed in on this device, else sign-in. */
function Onward({ signedIn }: { signedIn: boolean }) {
  const t = useTranslations("AuthAction");
  return (
    <Link href={signedIn ? "/dashboard" : "/sign-in"} className={CARD_BTN}>
      {signedIn ? t("toDashboard") : t("toSignIn")}
    </Link>
  );
}

/**
 * Confirms the email on a press, never on load: email scanners open links
 * ahead of the host and would use the code up. Checking the code on load
 * doesn't use it, and names the address being confirmed. Signed in here, the
 * host's card hears it too, so the banner goes, and the host goes straight to
 * the dashboard, which says so; signed out (often the phone, the dashboard
 * open elsewhere), the card says so and offers sign-in.
 */
function VerifyEmail({
  oobCode,
  signedIn,
}: {
  oobCode: string;
  signedIn: boolean;
}) {
  const t = useTranslations("AuthAction");
  const tAuth = useTranslations("Auth");
  const router = useRouter();
  const [state, setState] = useState<"ready" | "confirmed" | "expired">(
    "ready",
  );
  const [email, setEmail] = useState<string | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    checkActionCode(clientAuth(), oobCode).then(
      (info) => setEmail(info.data.email ?? null),
      (error) => {
        if (linkProblemOf(error) === "expired") setState("expired");
      },
    );
  }, [oobCode]);

  async function confirm() {
    setBusy(true);
    setProblem(null);
    try {
      await applyActionCode(clientAuth(), oobCode);
      /* The code is used now: confirmed, whatever telling the card does. */
      const told = signedIn && (await confirmEmail().catch(() => null));
      if (told && told.success && told.data.verified) {
        router.replace(`/dashboard?${EMAIL_CONFIRMED_PARAM}=1`);
        return;
      }
      setState("confirmed");
    } catch (error) {
      onLinkError(error, () => setState("expired"), setProblem);
    }
    setBusy(false);
  }

  if (state === "expired") return <ExpiredCard />;
  if (state === "confirmed") {
    return (
      <Card state="confirmed" title={t("confirmedTitle")}>
        <CardText>{t("confirmedText")}</CardText>
        <Onward signedIn={signedIn} />
      </Card>
    );
  }
  return (
    <Card state="verifyEmail" title={t("verifyTitle")}>
      <CardText>
        {email
          ? t.rich("verifyTextFor", {
              email,
              b: (chunks) => <b className="strong-text">{chunks}</b>,
            })
          : t("verifyText")}
      </CardText>
      {problem ? (
        <p role="alert" className={ERROR}>
          {tAuth(problem)}
        </p>
      ) : null}
      <button
        type="button"
        disabled={busy}
        onClick={() => void confirm()}
        className={CARD_BTN}
      >
        {t("verifyButton")}
      </button>
    </Card>
  );
}

/**
 * A new password for the account the link is for. Checking the code on load
 * doesn't use it up; saving the password does.
 */
function ResetPassword({ oobCode }: { oobCode: string }) {
  const t = useTranslations("AuthAction");
  const tAuth = useTranslations("Auth");
  const [email, setEmail] = useState<string | null>(null);
  const [state, setState] = useState<"ready" | "changed" | "expired">("ready");
  const [problem, setProblem] = useState<Problem | null>(null);
  const { register, handleSubmit, formState } = useForm<{ password: string }>({
    defaultValues: { password: "" },
  });
  const { errors, isSubmitting } = formState;

  useEffect(() => {
    verifyPasswordResetCode(clientAuth(), oobCode).then(setEmail, (error) =>
      onLinkError(error, () => setState("expired"), setProblem),
    );
  }, [oobCode]);

  const save = handleSubmit(async ({ password }) => {
    setProblem(null);
    try {
      await confirmPasswordReset(clientAuth(), oobCode, password);
      setState("changed");
    } catch (error) {
      onLinkError(error, () => setState("expired"), setProblem);
    }
  });

  if (state === "expired") return <ExpiredCard />;
  if (state === "changed") {
    return (
      <Card state="changed" title={t("changedTitle")}>
        <CardText>{t("changedText")}</CardText>
        {/* A new password ends the old sessions: always sign in again. */}
        <Onward signedIn={false} />
      </Card>
    );
  }
  return (
    <Card state="resetPassword" title={t("resetTitle")} form>
      {email ? <p className="body-text">{t("resetFor", { email })}</p> : null}
      <form onSubmit={save} noValidate className="flex flex-col gap-4">
        <Field
          id="new-password"
          label={t("newPassword")}
          error={errors.password?.message}
        >
          <input
            id="new-password"
            type="password"
            autoComplete="new-password"
            aria-invalid={errors.password ? true : undefined}
            {...register("password", {
              required: tAuth("passwordRequired"),
              minLength: {
                value: ACCOUNT_PASSWORD_MIN,
                message: tAuth("passwordShort", { min: ACCOUNT_PASSWORD_MIN }),
              },
            })}
            className={INPUT}
          />
        </Field>
        {problem ? (
          <p role="alert" className={ERROR}>
            {tAuth(problem)}
          </p>
        ) : null}
        <button type="submit" disabled={isSubmitting} className={FORM_BTN}>
          {t("savePassword")}
        </button>
      </form>
    </Card>
  );
}

/** What an email's link opens: confirm the email, or choose a new password. */
export function AuthAction({
  mode,
  oobCode,
  signedIn,
}: {
  mode: ActionMode;
  oobCode: string;
  signedIn: boolean;
}) {
  return mode === "verifyEmail" ? (
    <VerifyEmail oobCode={oobCode} signedIn={signedIn} />
  ) : (
    <ResetPassword oobCode={oobCode} />
  );
}
