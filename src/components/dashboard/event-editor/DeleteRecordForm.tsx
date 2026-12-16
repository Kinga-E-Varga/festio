"use client";

import { useForm, useWatch } from "react-hook-form";
import {
  ConfirmPassword,
  useConfirmIdentity,
} from "@/components/dashboard/event-editor/ConfirmPassword";
import { RollOut } from "@/components/dashboard/event-editor/RollOut";
import { BTN_DANGER, BTN_DANGER_OUTLINE } from "@/components/dashboard/styles";
import { ButtonIcon } from "@/components/icons";
import type { HostLogin } from "@/db/reads/host";
import type { SaveError } from "@/db/writes/save";
import type { ActionResult } from "@/types/actions";

interface DeleteProps {
  /** The delete itself, with the fresh sign-in's token: Delete guest data's, or Delete event's. */
  action: (idToken: string) => Promise<ActionResult<undefined, SaveError>>;
  /** Its button's words. */
  label: string;
  /** The step back beside it, which closes the form ("Keep the data"). */
  keepLabel: string;
  onKeep: () => void;
  login: HostLogin;
  /** After the server deleted it. */
  onDelete: () => void;
  onError: (message: string) => void;
}

/**
 * A delete that can't be undone, behind the host's password (or Google), so
 * its button stays off until it is filled: an event's guest data now (once it
 * has happened or been frozen), or the whole event. Its row's button
 * opens it; its own step back closes it.
 */
export function DeleteRecordForm({
  open,
  ...props
}: DeleteProps & { open: boolean }) {
  return (
    <RollOut open={open}>
      <DeleteFields {...props} />
    </RollOut>
  );
}

/** The form itself, built afresh each time it opens. */
function DeleteFields({
  action,
  label,
  keepLabel,
  onKeep,
  login,
  onDelete,
  onError,
}: DeleteProps) {
  const { register, control, handleSubmit } = useForm<{
    password: string;
  }>({ defaultValues: { password: "" } });
  const password = useWatch({ control, name: "password" });
  const identity = useConfirmIdentity(login, onError);
  const ready = (!login.password || password.length > 0) && !identity.busy;

  async function submit(values: { password: string }) {
    const done = await identity.run(values.password, action);
    if (done) onDelete();
  }

  return (
    <form onSubmit={handleSubmit(submit)} className="flex flex-col gap-4">
      <ConfirmPassword
        id="delete-password"
        login={login}
        field={register("password", { required: login.password })}
        error={identity.error}
      />
      {/* The step back first, the delete beside it, as the app's other confirms. */}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={onKeep} className={BTN_DANGER_OUTLINE}>
          {keepLabel}
        </button>
        <button type="submit" disabled={!ready} className={BTN_DANGER}>
          <ButtonIcon name="trash" />
          {label}
        </button>
      </div>
    </form>
  );
}
