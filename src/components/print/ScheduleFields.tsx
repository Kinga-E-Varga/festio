import { useTranslations } from "next-intl";
import { SwitchCard } from "@/components/editor/SwitchCard";
import type { PaperContent } from "@/lib/concertina";
import type { ConcertinaSettings } from "@/types/print";

/** The schedule on the card: which of its events are printed. */
export function ScheduleFields({
  settings,
  schedule,
  onEvent,
}: {
  settings: ConcertinaSettings;
  schedule: NonNullable<PaperContent["schedule"]>;
  onEvent: (id: string, on: boolean) => void;
}) {
  const t = useTranslations("ConcertinaPanel");
  return (
    <fieldset className="flex flex-col">
      <legend className="mb-1.5 editor-heading">{t("events")}</legend>
      <p className="hint-text">{t("eventsHint")}</p>
      {schedule.days.map(({ date, items }, day) => (
        <div key={day} className="mt-3 flex flex-col gap-2">
          {date ? <p className="meta-face">{date}</p> : null}
          {items.map(({ id, time, title }, index) => (
            <SwitchCard
              key={index}
              id={`concertina-event-${day}-${index}`}
              label={[time, title].filter(Boolean).join(" · ")}
              checked={!settings.hiddenEvents.includes(id)}
              onChange={(on) => onEvent(id, on)}
            />
          ))}
        </div>
      ))}
    </fieldset>
  );
}
