"use client";

import { useTranslations } from "next-intl";
import { deleteEventWhole } from "@/actions/event";
import { DeleteRecordForm } from "@/components/dashboard/event-editor/DeleteRecordForm";
import type { HostLogin } from "@/db/reads/host";
import { useRouter } from "@/i18n/navigation";

/**
 * Delete event's password form, shared by Event settings' row and a closed
 * event's Overview box: everything goes, then back to the dashboard.
 */
export function DeleteEventForm({
  eventId,
  open,
  onKeep,
  login,
  onError,
  onDeleted,
}: {
  eventId: string;
  open: boolean;
  onKeep: () => void;
  login: HostLogin;
  onError: (message: string) => void;
  /** Before leaving for the dashboard: the toast. */
  onDeleted: (message: string) => void;
}) {
  const t = useTranslations("EventEditor");
  const router = useRouter();
  return (
    <DeleteRecordForm
      open={open}
      action={(idToken) => deleteEventWhole(eventId, { idToken })}
      label={t("deleteEventButton")}
      keepLabel={t("deleteEventKeep")}
      onKeep={onKeep}
      login={login}
      onError={onError}
      onDelete={() => {
        onDeleted(t("eventDeleted"));
        router.push("/dashboard");
      }}
    />
  );
}
