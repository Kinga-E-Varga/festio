"use client";

import { signOut } from "firebase/auth";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { deleteAccount } from "@/actions/account";
import {
  ConfirmPassword,
  useConfirmIdentity,
} from "@/components/dashboard/event-editor/ConfirmPassword";
import { RollOut } from "@/components/dashboard/event-editor/RollOut";
import {
  ActionRow,
  SettingsCard,
} from "@/components/dashboard/event-editor/SettingsCard";
import { Toast, useToast } from "@/components/dashboard/Toast";
import {
  BTN_DANGER,
  BTN_DANGER_OUTLINE,
  LINK_TEXT,
} from "@/components/dashboard/styles";
import { ButtonIcon } from "@/components/icons";
import type { HostLogin } from "@/db/reads/host";
import { Link } from "@/i18n/navigation";
import { leaveAccount } from "@/lib/account-exit";
import type { Language } from "@/lib/language";
import { clientAuth } from "@/lib/firebase-client";
import { forgetHostUid } from "@/lib/firebase-live";
import { forgetSavedLists } from "@/lib/saved-lists";

interface DeleteAccountProps {
  login: HostLogin;
  /** The events still to come and not cancelled: while there are any, the account stays. */
  activeEvents: { id: string; title: string }[];
}

/**
 * Settings' Danger zone: deleting the account with every event in it. While
 * an event is still to come, the row names them instead of offering the
 * button; otherwise the button opens the password (or Google) form.
 */
export function DeleteAccount({ login, activeEvents }: DeleteAccountProps) {
  const t = useTranslations("Settings");
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const blocked = activeEvents.length > 0;

  return (
    <>
      <SettingsCard title={t("cardTitle")}>
        <ActionRow
          title={t("deleteTitle")}
          action={
            blocked ? null : (
              <button
                type="button"
                className={open ? BTN_DANGER_OUTLINE : BTN_DANGER}
                onClick={() => setOpen(!open)}
              >
                {open ? null : <ButtonIcon name="trash" />}
                {open ? t("keep") : t("deleteButton")}
              </button>
            )
          }
          below={
            blocked ? (
              <ActiveEvents events={activeEvents} />
            ) : (
              <RollOut open={open}>
                <DeleteFields
                  login={login}
                  onError={(message) => toast.show(message, "error")}
                />
              </RollOut>
            )
          }
        >
          {t("deleteBody")}
        </ActionRow>
      </SettingsCard>
      <Toast message={toast.message} tone={toast.tone} />
    </>
  );
}

/** Why the account can't go yet, and each event in the way, a link to its settings. */
function ActiveEvents({
  events,
}: {
  events: DeleteAccountProps["activeEvents"];
}) {
  const t = useTranslations("Settings");
  return (
    <div className="mt-3">
      <p className="hint-text">{t("activeBody")}</p>
      <ul className="mt-2 flex flex-col gap-1">
        {events.map((event) => (
          <li key={event.id}>
            <Link
              href={`/dashboard/events/${event.id}/details`}
              className={LINK_TEXT}
            >
              {event.title}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The form itself, built afresh each time it opens. */
function DeleteFields({
  login,
  onError,
}: {
  login: HostLogin;
  onError: (message: string) => void;
}) {
  const t = useTranslations("Settings");
  const locale = useLocale() as Language;
  const { register, control, handleSubmit } = useForm<{
    password: string;
  }>({ defaultValues: { password: "" } });
  const password = useWatch({ control, name: "password" });
  const identity = useConfirmIdentity(login, onError);
  const ready = (!login.password || password.length > 0) && !identity.busy;

  /** Signs this browser out as Log out does, then leaves the account's pages for `exit`. */
  function leave(exit: "deleted" | "unfinished") {
    forgetSavedLists();
    forgetHostUid();
    void signOut(clientAuth());
    leaveAccount(exit, locale);
  }

  async function submit(values: { password: string }) {
    const done = await identity.run(values.password, async (idToken) => {
      const result = await deleteAccount({ idToken });
      if (result.success || result.error !== "unfinished") return result;
      /* Stopped halfway: the session is gone, sign-in says what happens next. Never settles: the page is leaving. */
      leave("unfinished");
      return new Promise<never>(() => {});
    });
    if (done) leave("deleted");
  }

  return (
    <form onSubmit={handleSubmit(submit)} className="flex flex-col gap-4">
      <ConfirmPassword
        id="delete-account-password"
        login={login}
        field={register("password", { required: login.password })}
        error={identity.error}
      />
      <div className="flex justify-end">
        <button type="submit" disabled={!ready} className={BTN_DANGER}>
          <ButtonIcon name="trash" />
          {t("confirm")}
        </button>
      </div>
    </form>
  );
}
