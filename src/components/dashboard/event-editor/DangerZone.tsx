"use client";

import { useLocale, useTranslations } from "next-intl";
import { deleteEventNow } from "@/actions/event";
import { DeleteEventForm } from "@/components/dashboard/event-editor/DeleteEventForm";
import { FreezeEventForm } from "@/components/dashboard/event-editor/FreezeEventForm";
import { ExportGuestLink } from "@/components/dashboard/ExportGuestData";
import { DeleteRecordForm } from "@/components/dashboard/event-editor/DeleteRecordForm";
import { FreezeNoteForm } from "@/components/dashboard/event-editor/FreezeNoteForm";
import { ReopenChoice } from "@/components/dashboard/event-editor/ReopenChoice";
import {
  ActionRow,
  SettingsCard,
} from "@/components/dashboard/event-editor/SettingsCard";
import { BTN_DANGER, BTN_DANGER_OUTLINE } from "@/components/dashboard/styles";
import type { ToastTone } from "@/components/dashboard/Toast";
import { ButtonIcon } from "@/components/icons";
import { useState, type ReactNode } from "react";
import type { HostLogin } from "@/db/reads/host";
import { useRouter } from "@/i18n/navigation";
import {
  dateLocked,
  deletionDate,
  eventPath,
  formatDay,
  formatEventDate,
  isPast,
} from "@/lib/event";
import type { DashboardEvent, IconName } from "@/types/dashboard";

interface DangerZoneProps {
  event: DashboardEvent;
  /** How the host confirms it's them: password, or Google. */
  login: HostLogin;
  onAction: (message: string, tone: ToastTone) => void;
}

interface RowProps {
  title: string;
  children: ReactNode;
  below?: ReactNode;
  /** Beside its button: a link to a step to take first. */
  aside?: ReactNode;
  /** The row's button; a row without one only explains. `quiet`: the danger outline, for a step back or Reopen. */
  action?: {
    icon?: IconName;
    label: string;
    onClick: () => void;
    quiet?: boolean;
    disabled?: boolean;
  };
}

/** A row's button that rolls out its form (freeze, a delete, Reopen, Edit note), which holds its own step back. */
function opener(
  open: boolean,
  setOpen: (open: boolean) => void,
  start: { icon?: IconName; label: string; quiet?: boolean },
): RowProps["action"] {
  return open ? undefined : { ...start, onClick: () => setOpen(true) };
}

/** One choice as a row: what it does, and the button that does it. */
function Row({ title, children, below, aside, action }: RowProps) {
  return (
    <ActionRow
      title={title}
      below={below}
      action={
        /* The export stays while the password form is open below. */
        action || aside ? (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {action ? (
              <button
                type="button"
                className={action.quiet ? BTN_DANGER_OUTLINE : BTN_DANGER}
                onClick={action.onClick}
                disabled={action.disabled}
              >
                {action.icon ? <ButtonIcon name={action.icon} /> : null}
                {action.label}
              </button>
            ) : null}
            {aside}
          </div>
        ) : null
      }
    >
      {children}
    </ActionRow>
  );
}

export function DangerZone({ event, login, onAction }: DangerZoneProps) {
  const t = useTranslations("EventEditor");
  const locale = useLocale();
  const router = useRouter();
  const replied = event.rsvp.replied;
  const [freezing, setFreezing] = useState(false);
  const [editingNote, setEditingNote] = useState(false);
  const [deletingRecord, setDeletingRecord] = useState(false);
  const [deletingEvent, setDeletingEvent] = useState(false);
  const [reopening, setReopening] = useState(false);
  /* A frozen event can be reopened, or deleted (its guest data or whole), any time. */
  const frozen = event.frozen ?? false;
  const showPast = !frozen && isPast(event);
  /* A live event explains why it has no delete, under its freeze row. */
  const showLive = !frozen && !isPast(event);
  /* Freezing works only before the event's day starts. */
  const showFreeze = showLive && !dateLocked(event);

  const errorToast = (message: string) => onAction(message, "error");
  /* The delete row's switch and its password form: a past event's and a frozen one's. */
  const deleteRecord = {
    action: opener(deletingRecord, setDeletingRecord, {
      icon: "trash",
      label: t("deleteNow"),
    }),
    aside: <ExportGuestLink event={event} />,
    below: (
      <DeleteRecordForm
        open={deletingRecord}
        action={(idToken) => deleteEventNow(event.id, { idToken })}
        label={t("deleteNow")}
        keepLabel={t("pastKeep")}
        onKeep={() => setDeletingRecord(false)}
        login={login}
        onError={errorToast}
        onDelete={() => {
          onAction(t("pastDeleted"), "neutral");
          /* What is left: the event and its invitation. */
          router.push(eventPath(event.id));
        }}
      />
    ),
  };
  const deletionLabel = formatEventDate(deletionDate(event), locale);
  /* Its guest data already deleted: the rows say when, with nothing to press. */
  const dataGone = event.dataDeletedOn
    ? t("deletedOnPast", { date: formatDay(event.dataDeletedOn, locale) })
    : null;
  const deleteRow = dataGone ? {} : deleteRecord;

  return (
    <SettingsCard title={t("dangerSection")}>
      <div>
        {/* Why a live event has no deletes, before the freeze they point to. */}
        {showLive ? (
          <>
            <Row title={t("liveDataTitle")}>{t("liveDataBody")}</Row>
            <Row title={t("liveDeleteTitle")}>{t("liveDeleteBody")}</Row>
          </>
        ) : null}

        {showFreeze ? (
          <Row
            title={t("freezeTitle")}
            action={opener(freezing, setFreezing, {
              icon: "ban",
              label: t("freezeButton"),
            })}
            below={
              <FreezeEventForm
                open={freezing}
                eventId={event.id}
                login={login}
                onError={errorToast}
                onKeep={() => setFreezing(false)}
                onFrozen={() => {
                  setFreezing(false);
                  onAction(t("frozen"), "neutral");
                }}
              />
            }
          >
            {t("freezeBody", {
              count: replied,
              date: formatDay(event.date, locale),
            })}
          </Row>
        ) : null}

        {frozen ? (
          <>
            <Row
              title={t("frozenTitle")}
              action={opener(editingNote, setEditingNote, {
                icon: "pencil",
                label: t("editNote"),
                quiet: true,
              })}
              below={
                <FreezeNoteForm
                  open={editingNote}
                  eventId={event.id}
                  message={event.freezeMessage ?? ""}
                  onBack={() => setEditingNote(false)}
                  onError={errorToast}
                  onSaved={() => {
                    setEditingNote(false);
                    onAction(t("noteSaved"), "neutral");
                  }}
                />
              }
            >
              <span className="flex flex-col gap-2">
                <span className="italic">“{event.freezeMessage}”</span>
                <span>{t("frozenBody", { date: deletionLabel })}</span>
              </span>
            </Row>

            <Row
              title={t("reopenTitle")}
              action={opener(reopening, setReopening, {
                label: t("reopenButton"),
                quiet: true,
              })}
              below={
                <ReopenChoice
                  open={reopening}
                  event={event}
                  login={login}
                  onBack={() => setReopening(false)}
                  onError={errorToast}
                  onReopened={() => {
                    setReopening(false);
                    onAction(t("reopened"), "neutral");
                  }}
                />
              }
            >
              {event.dataDeleted ? t("reopenDataGone") : t("reopenBody")}
            </Row>

            <Row title={t("deleteNow")} {...deleteRow}>
              {dataGone ?? t("frozenDataBody", { date: deletionLabel })}
            </Row>
          </>
        ) : null}

        {showPast ? (
          <Row title={t("pastTitle")} {...deleteRow}>
            {dataGone ?? t("pastBody", { date: deletionLabel })}
          </Row>
        ) : null}

        {frozen || showPast ? (
          <Row
            title={t("deleteEventTitle")}
            action={opener(deletingEvent, setDeletingEvent, {
              icon: "trash",
              label: t("deleteEventButton"),
            })}
            aside={dataGone ? null : <ExportGuestLink event={event} />}
            below={
              <DeleteEventForm
                eventId={event.id}
                open={deletingEvent}
                onKeep={() => setDeletingEvent(false)}
                login={login}
                onError={errorToast}
                onDeleted={(message) => onAction(message, "neutral")}
              />
            }
          >
            {t("deleteEventBody")}
          </Row>
        ) : null}
      </div>
    </SettingsCard>
  );
}
