import { useTranslations } from "next-intl";
import { ERROR, INPUT } from "@/components/dashboard/styles";
import {
  missingTimes,
  type PaperContent,
  type PlaceTime,
  timeOf,
} from "@/lib/concertina";
import type { ConcertinaSettings } from "@/types/print";

/** When each location starts, printed under what happens there: asked while the schedule isn't on the card. */
export function VenueTimes({
  settings,
  content,
  marked,
  eventDate,
  onChange,
}: {
  settings: ConcertinaSettings;
  content: PaperContent;
  /** The host tried to export: the empty ones say so. */
  marked: boolean;
  /** Each location's day until the host picks another. */
  eventDate: string;
  onChange: (
    place: PaperContent["location"]["places"][number],
    change: Partial<PlaceTime>,
  ) => void;
}) {
  const t = useTranslations("ConcertinaPanel");
  const missing = missingTimes(settings, content);
  return (
    <fieldset className="flex flex-col">
      <legend className="mb-1.5 editor-heading">{t("times")}</legend>
      <p className="hint-text">{t("timesHint")}</p>
      {content.location.places.map((place, index) => {
        const id = `concertina-time-${index}`;
        const { time, date } = timeOf(settings, content, place);
        const invalid = marked && missing.includes(place);
        return (
          <div
            key={index}
            role="group"
            aria-labelledby={`${id}-label`}
            className="mt-3 flex flex-col gap-1.5"
          >
            <p id={`${id}-label`} className="meta-face">
              {place.label || place.venue || place.address}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                aria-label={t("date")}
                value={date || eventDate}
                onChange={(event) =>
                  onChange(place, {
                    date:
                      event.target.value === eventDate
                        ? ""
                        : event.target.value,
                  })
                }
                className={INPUT}
              />
              <input
                id={id}
                type="time"
                aria-label={t("time")}
                required
                value={time}
                aria-invalid={invalid}
                aria-describedby={invalid ? `${id}-error` : undefined}
                onChange={(event) =>
                  onChange(place, { time: event.target.value })
                }
                className={INPUT}
              />
            </div>
            {invalid ? (
              <p id={`${id}-error`} className={ERROR}>
                {t("timeMissing")}
              </p>
            ) : null}
          </div>
        );
      })}
    </fieldset>
  );
}
