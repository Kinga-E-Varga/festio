"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { BoxHead } from "@/components/dashboard/BoxHead";
import { ExportLink } from "@/components/dashboard/ExportLink";
import { DeleteEventForm } from "@/components/dashboard/event-editor/DeleteEventForm";
import { BTN_DANGER, PAGE_BOX } from "@/components/dashboard/styles";
import { Toast, useToast } from "@/components/dashboard/Toast";
import { ButtonIcon } from "@/components/icons";
import type { HostLogin } from "@/db/reads/host";

/**
 * A closed event's Delete event, as Event settings' row: what goes and what
 * is kept, the button that opens the password form (its own step back
 * inside it), and Export beside it.
 */
export function DeleteEventBox({
  eventId,
  login,
}: {
  eventId: string;
  login: HostLogin;
}) {
  const t = useTranslations("EventEditor");
  const toast = useToast();
  const [deleting, setDeleting] = useState(false);

  return (
    <section className={PAGE_BOX}>
      <BoxHead title={t("deleteEventTitle")} />
      <p className="meta-text leading-[1.5]">{t("deleteEventBody")}</p>
      {/* The export stays while the password form is open below. */}
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        {deleting ? null : (
          <button
            type="button"
            onClick={() => setDeleting(true)}
            className={BTN_DANGER}
          >
            <ButtonIcon name="trash" />
            {t("deleteEventButton")}
          </button>
        )}
        <ExportLink />
      </div>
      <div className={deleting ? "mt-4" : ""}>
        <DeleteEventForm
          eventId={eventId}
          open={deleting}
          onKeep={() => setDeleting(false)}
          login={login}
          onError={(message) => toast.show(message, "error")}
          onDeleted={(message) => toast.show(message)}
        />
      </div>
      <Toast message={toast.message} tone={toast.tone} />
    </section>
  );
}
