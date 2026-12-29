"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { reopenEvent } from "@/actions/event";
import {
  ConfirmPassword,
  useConfirmIdentity,
} from "@/components/dashboard/event-editor/ConfirmPassword";
import { RollOut } from "@/components/dashboard/event-editor/RollOut";
import { ExportGuestLink } from "@/components/dashboard/ExportGuestData";
import { browserZone, tomorrowIn } from "@/components/create/zone";
import {
  BTN_DANGER,
  BTN_DANGER_OUTLINE,
  INPUT,
} from "@/components/dashboard/styles";
import { ButtonIcon } from "@/components/icons";
import type { HostLogin } from "@/db/reads/host";
import { orFailed } from "@/lib/action";
import type { DashboardEvent } from "@/types/dashboard";

interface ReopenProps {
  event: DashboardEvent;
  login: HostLogin;
  onBack: () => void;
  /** After the server reopened it. */
  onReopened: () => void;
  onError: (message: string) => void;
}

interface ReopenValues {
  date: string;
  password: string;
}

/**
 * Reopen, once asked for: the date (a day still to come), then, with
 * replies on record, keep them or start fresh. Starting fresh deletes the
 * replies (the guest list and seating stay), so it asks for the password
 * and offers the export first. Its row's button opens it; its own step back
 * closes it.
 */
export function ReopenChoice({
  open,
  ...props
}: ReopenProps & { open: boolean }) {
  return (
    <RollOut open={open}>
      <ReopenFields {...props} />
    </RollOut>
  );
}

/** The form itself, built afresh each time it opens. */
function ReopenFields({
  event,
  login,
  onBack,
  onReopened,
  onError,
}: ReopenProps) {
  const t = useTranslations("EventEditor");
  const tError = useTranslations("SaveErrors");
  /* Tomorrow on this browser's clock: the earliest date the field offers. The server checks it on the event's. */
  const [earliest] = useState(() => tomorrowIn(browserZone(), new Date()));
  const [fresh, setFresh] = useState(false);
  const [busy, setBusy] = useState(false);
  const { register, control, handleSubmit } = useForm<ReopenValues>({
    defaultValues: { date: event.date, password: "" },
  });
  const date = useWatch({ control, name: "date" });
  const password = useWatch({ control, name: "password" });
  const identity = useConfirmIdentity(login, onError);
  /* Its guest data deleted, there is nothing to keep: it reopens empty. */
  const asks = event.rsvp.replied > 0 && !event.dataDeleted;
  const dateOk = date >= earliest;
  const closeResets = date !== event.date && !!event.repliesCloseAt;

  async function keep({ date }: ReopenValues) {
    setBusy(true);
    const result = await orFailed(
      reopenEvent(event.id, { date, freshStart: false }),
    );
    setBusy(false);
    if (result.success) onReopened();
    else onError(tError(result.error));
  }

  async function startFresh({ date, password }: ReopenValues) {
    const done = await identity.run(password, (idToken) =>
      reopenEvent(event.id, { date, freshStart: true, idToken }),
    );
    if (done) onReopened();
  }

  const waiting = busy || identity.busy;

  return (
    <form
      onSubmit={handleSubmit(fresh ? startFresh : keep)}
      className="flex flex-col gap-4"
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor="reopen-date" className="muted-text">
          {t("reopenDateLabel")}
        </label>
        <input
          id="reopen-date"
          type="date"
          min={earliest}
          {...register("date", { required: true })}
          className={`${INPUT} @min-[420px]:max-w-[200px]`}
        />
        {closeResets ? (
          <p className="hint-text">{t("reopenCloseReset")}</p>
        ) : null}
      </div>

      {asks && !fresh ? (
        <p className="hint-text">
          {t("reopenAsk", { count: event.rsvp.replied })}
        </p>
      ) : null}

      {fresh ? (
        <>
          <p className="hint-text">{t("reopenFreshBody")}</p>
          <ExportGuestLink event={event} className="self-start" />
          <ConfirmPassword
            id="reopen-password"
            login={login}
            field={register("password", { required: login.password })}
            error={identity.error}
          />
        </>
      ) : null}

      {/* The step back first, as the app's other confirms. */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={fresh ? () => setFresh(false) : onBack}
          className={BTN_DANGER_OUTLINE}
        >
          {t("reopenBack")}
        </button>
        {fresh ? (
          <button
            type="submit"
            disabled={
              !dateOk || waiting || (login.password && password.length === 0)
            }
            className={BTN_DANGER}
          >
            <ButtonIcon name="trash" />
            {t("reopenFresh")}
          </button>
        ) : (
          <>
            <button
              type="submit"
              disabled={!dateOk || waiting}
              className={BTN_DANGER_OUTLINE}
            >
              {t(asks ? "reopenKeep" : "reopenButton")}
            </button>
            {asks ? (
              <button
                type="button"
                onClick={() => setFresh(true)}
                disabled={!dateOk || waiting}
                className={BTN_DANGER}
              >
                {t("reopenStartFresh")}
              </button>
            ) : null}
          </>
        )}
      </div>
    </form>
  );
}
