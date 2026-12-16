"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { saveFreezeMessage } from "@/actions/event";
import { FreezeMessageField } from "@/components/dashboard/event-editor/FreezeEventForm";
import { RollOut } from "@/components/dashboard/event-editor/RollOut";
import { BTN_GHOST_LIGHT, BTN_PRIMARY } from "@/components/dashboard/styles";
import { orFailed } from "@/lib/action";

interface NoteProps {
  eventId: string;
  /** The message guests see now. */
  message: string;
  onBack: () => void;
  onSaved: () => void;
  onError: (message: string) => void;
}

/**
 * Edit note, on a frozen event: the Freeze form's message field, filled in,
 * with Save and a step back. No password: nothing is lost.
 */
export function FreezeNoteForm({
  open,
  ...props
}: NoteProps & { open: boolean }) {
  return (
    <RollOut open={open}>
      <NoteFields {...props} />
    </RollOut>
  );
}

/** The form itself, built afresh each time it opens. */
function NoteFields({ eventId, message, onBack, onSaved, onError }: NoteProps) {
  const t = useTranslations("EventEditor");
  const tError = useTranslations("SaveErrors");
  const [busy, setBusy] = useState(false);
  const { register, control, handleSubmit } = useForm<{ message: string }>({
    defaultValues: { message },
  });
  const typed = useWatch({ control, name: "message" }).trim();
  const ready = typed.length > 0 && typed !== message && !busy;

  async function submit(values: { message: string }) {
    setBusy(true);
    const result = await orFailed(
      saveFreezeMessage(eventId, { message: values.message.trim() }),
    );
    setBusy(false);
    if (result.success) onSaved();
    else onError(tError(result.error));
  }

  return (
    <form onSubmit={handleSubmit(submit)} className="flex flex-col gap-4">
      <FreezeMessageField field={register("message", { required: true })} />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={onBack} className={BTN_GHOST_LIGHT}>
          {t("cancel")}
        </button>
        <button type="submit" disabled={!ready} className={BTN_PRIMARY}>
          {t("save")}
        </button>
      </div>
    </form>
  );
}
