"use client";

import { useTranslations } from "next-intl";
import { useForm, useWatch, type UseFormRegisterReturn } from "react-hook-form";
import {
  BTN_DANGER,
  BTN_DANGER_OUTLINE,
  INPUT,
} from "@/components/dashboard/styles";
import {
  ConfirmPassword,
  useConfirmIdentity,
} from "@/components/dashboard/event-editor/ConfirmPassword";
import { RollOut } from "@/components/dashboard/event-editor/RollOut";
import { ButtonIcon } from "@/components/icons";
import { freezeEvent } from "@/actions/event";
import { FREEZE_MESSAGE_MAX } from "@/db/limits";
import type { HostLogin } from "@/db/reads/host";

interface FreezeValues {
  message: string;
  password: string;
}

interface FreezeProps {
  eventId: string;
  login: HostLogin;
  /** After the server froze it. */
  onFrozen: () => void;
  /** The step back beside Freeze event, which closes the form (Keep the event). */
  onKeep: () => void;
  onError: (message: string) => void;
}

/**
 * Freezing, once asked for: the short message the invitation shows in its
 * place, and the host's password (or Google) to confirm it is them. Freeze
 * event stays off until both are filled. Its row's button opens it; its own
 * step back (Keep the event) closes it.
 */
export function FreezeEventForm({
  open,
  ...props
}: FreezeProps & { open: boolean }) {
  return (
    <RollOut open={open}>
      <FreezeFields {...props} />
    </RollOut>
  );
}

/** The form itself, built afresh each time it opens. */
function FreezeFields({
  eventId,
  login,
  onFrozen,
  onKeep,
  onError,
}: FreezeProps) {
  const t = useTranslations("EventEditor");
  const { register, control, handleSubmit } = useForm<FreezeValues>({
    defaultValues: { message: "", password: "" },
  });
  const message = useWatch({ control, name: "message" });
  const password = useWatch({ control, name: "password" });
  const identity = useConfirmIdentity(login, onError);
  const ready =
    message.trim().length > 0 &&
    (!login.password || password.length > 0) &&
    !identity.busy;

  async function submit(values: FreezeValues) {
    const done = await identity.run(values.password, (idToken) =>
      freezeEvent(eventId, { message: values.message.trim(), idToken }),
    );
    if (done) onFrozen();
  }

  return (
    <form onSubmit={handleSubmit(submit)} className="flex flex-col gap-4">
      <FreezeMessageField field={register("message", { required: true })} />

      <ConfirmPassword
        id="freeze-password"
        login={login}
        field={register("password", { required: login.password })}
        error={identity.error}
      />

      {/* The step back first, Freeze event beside it, as the deletes. */}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={onKeep} className={BTN_DANGER_OUTLINE}>
          {t("freezeKeep")}
        </button>
        <button type="submit" disabled={!ready} className={BTN_DANGER}>
          <ButtonIcon name="ban" />
          {t("freezeButton")}
        </button>
      </div>
    </form>
  );
}

/** The message guests see while the event is frozen: the Freeze form's, and Edit note's. */
export function FreezeMessageField({
  field,
}: {
  field: UseFormRegisterReturn;
}) {
  const t = useTranslations("EventEditor");

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor="freeze-message" className="muted-text">
        {t("freezeMessageLabel")}
      </label>
      <textarea
        id="freeze-message"
        rows={3}
        maxLength={FREEZE_MESSAGE_MAX}
        placeholder={t("freezeMessagePlaceholder")}
        {...field}
        className={`${INPUT} resize-y`}
      />
      <p className="hint-text">
        {t("freezeMessageHint", { max: FREEZE_MESSAGE_MAX })}
      </p>
    </div>
  );
}
