"use client";

import { useTranslations } from "next-intl";
import { createContext, use, useState } from "react";
import { ERROR, INPUT } from "@/components/dashboard/styles";
import { browserZone, tomorrowIn } from "@/components/create/zone";
import { dateAllowed } from "@/lib/draft";

/**
 * On an event still being made, how the editor's Content tab changes the
 * event's date; null once it is made, where the date is Event settings'.
 */
export const DraftDateContext = createContext<((date: string) => void) | null>(
  null,
);

/** The draft's date changer, or null on a made event. */
export function useDraftDate() {
  return use(DraftDateContext);
}

/**
 * The event's date as a field, on a draft only: a date after today on the
 * browser's clock (Checkout checks it again) goes to the invitation as
 * typed; anything else stays in the field with its error, the invitation
 * keeping the last good one.
 */
export function DraftDateInput({
  id,
  date,
  onDate,
}: {
  id: string;
  date: string;
  onDate: (date: string) => void;
}) {
  const t = useTranslations("Create");
  const [zone] = useState(browserZone);
  const [min] = useState(() => tomorrowIn(zone, new Date()));
  const [typed, setTyped] = useState(date);
  const good = dateAllowed(typed, zone, new Date());

  return (
    <>
      <input
        id={id}
        type="date"
        min={min}
        value={typed}
        aria-invalid={good ? undefined : true}
        onChange={(control) => {
          const next = control.target.value;
          setTyped(next);
          if (dateAllowed(next, zone, new Date())) onDate(next);
        }}
        className={`${INPUT} max-w-[220px]`}
      />
      {good ? null : <p className={ERROR}>{t("dateInvalid")}</p>}
    </>
  );
}
