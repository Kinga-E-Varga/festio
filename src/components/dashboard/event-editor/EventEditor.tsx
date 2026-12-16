"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Banner } from "@/components/dashboard/Banner";
import { Toast, useToast } from "@/components/dashboard/Toast";
import { DangerZone } from "@/components/dashboard/event-editor/DangerZone";
import { DetailsSection } from "@/components/dashboard/event-editor/DetailsSection";
import { PackageSection } from "@/components/dashboard/event-editor/PackageSection";
import { GuestsSection } from "@/components/dashboard/event-editor/GuestsSection";
import { LinkSection } from "@/components/dashboard/event-editor/LinkSection";
import type { CardEditing } from "@/components/dashboard/event-editor/SettingsCard";
import { useEventForm } from "@/components/dashboard/event-editor/useEventForm";
import type { HostLogin } from "@/db/reads/host";
import { isReadOnly } from "@/lib/event";
import { useLeaveWarning } from "@/lib/leave-warning";
import type { DashboardEvent } from "@/types/dashboard";

/**
 * Every editable part of one event record. The form holds the host's edits
 * until they save, then sends them to the server.
 */
interface EventEditorProps {
  event: DashboardEvent;
  /** How many names are on the pre-loaded list. */
  listCount: number;
  /** How the host confirms it's them before freezing or deleting. */
  login: HostLogin;
}

/** The cards with fields behind an Edit; Package and the danger card hold actions instead. */
type CardId = "general" | "replies" | "link";

export function EventEditor(props: EventEditorProps) {
  const toast = useToast();
  return (
    <>
      {/* A reopen's new date starts the form afresh; the toast outlives it. */}
      <EventCards key={props.event.date} {...props} toast={toast} />
      <Toast message={toast.message} tone={toast.tone} />
    </>
  );
}

function EventCards({
  event,
  listCount,
  login,
  toast,
}: EventEditorProps & { toast: ReturnType<typeof useToast> }) {
  const t = useTranslations("EventEditor");
  const tError = useTranslations("SaveErrors");
  const form = useEventForm(event);
  /* One card open at a time: Edit on another closes this one first. */
  const [open, setOpen] = useState<CardId | null>(null);
  /* The card asked for while the open one has unsaved changes, and how many times: the open card asks before they go. */
  const [pending, setPending] = useState<{
    card: CardId;
    asked: number;
  } | null>(null);
  useLeaveWarning(form.save.dirty, t("leaveUnsaved"));
  /* Past and not frozen: the settings are read only; the danger card stays. */
  const readOnly = isReadOnly(event);

  function editing(card: CardId): CardEditing {
    return {
      open: open === card,
      onEdit: () => {
        if (open !== null && form.save.dirty)
          setPending({ card, asked: (pending?.asked ?? 0) + 1 });
        else setOpen(card);
      },
      onCancel: () => {
        form.save.cancel();
        setOpen(null);
        setPending(null);
      },
      /* No confirm first: each change guests would notice has its own warning to tick. */
      onSave: async () => {
        if (!form.save.canSave) return;
        const result = await form.save.submit();
        if (!result.success) {
          toast.show(tError(result.error), "error");
          return;
        }
        setOpen(null);
        setPending(null);
        toast.show(t("saved"));
      },
      canSave: form.save.canSave,
      readOnly,
      prompt:
        open === card && pending
          ? {
              asked: pending.asked,
              onKeep: () => setPending(null),
              onDiscard: () => {
                form.save.cancel();
                setOpen(pending.card);
                setPending(null);
              },
            }
          : null,
    };
  }

  return (
    <div className="mt-8 flex flex-col gap-5">
      {readOnly ? (
        <Banner tone="infoEdged" icon="info" title={t("pastReadOnly")} />
      ) : null}
      <DetailsSection event={event} form={form} editing={editing("general")} />
      <LinkSection
        event={event}
        form={form}
        editing={editing("link")}
        emailVerified={login.emailVerified}
      />
      <GuestsSection
        event={event}
        form={form}
        editing={editing("replies")}
        listCount={listCount}
      />
      <PackageSection event={event} />
      <DangerZone event={event} login={login} onAction={toast.show} />
    </div>
  );
}
