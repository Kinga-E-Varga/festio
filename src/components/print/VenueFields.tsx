import { useTranslations } from "next-intl";
import { ERROR, INPUT } from "@/components/dashboard/styles";
import { CONCERTINA_PLACE_LABEL_MAX } from "@/db/limits";
import {
  asksTimes,
  missingTimes,
  placeLabel,
  type PaperContent,
  type Place,
  type PlaceTime,
  timeOf,
} from "@/lib/concertina";
import type { ConcertinaSettings } from "@/types/print";
import { FieldGroup } from "./FieldGroup";

/** Each location's own fields for the card: what happens there (as online until reworded here) and, while the schedule isn't on it, when it starts. */
export function VenueFields({
  settings,
  content,
  marked,
  eventDate,
  onLabel,
  onTime,
}: {
  settings: ConcertinaSettings;
  content: PaperContent;
  /** The host tried to export: the empty ones say so. */
  marked: boolean;
  /** Each location's day until the host picks another. */
  eventDate: string;
  onLabel: (place: Place, label: string) => void;
  onTime: (place: Place, change: Partial<PlaceTime>) => void;
}) {
  const t = useTranslations("ConcertinaPanel");
  const { places } = content.location;
  if (places.length === 0) return null;
  const timed = asksTimes(settings);
  const missing = missingTimes(settings, content);
  return (
    <FieldGroup title={t("places")} hint={timed ? t("timesHint") : undefined}>
      {places.map((place, index) => {
        const id = `concertina-place-${index}`;
        const { time, date } = timeOf(settings, content, place);
        const invalid = marked && missing.includes(place);
        return (
          <div
            key={index}
            role="group"
            aria-labelledby={`${id}-label`}
            className="mt-3 flex flex-col gap-1.5"
          >
            <p id={`${id}-label`} className="row-text font-medium">
              {place.venue || place.address}
            </p>
            <input
              type="text"
              aria-label={t("placeLabel")}
              maxLength={CONCERTINA_PLACE_LABEL_MAX}
              placeholder={place.label || t("placeLabelPlaceholder")}
              value={placeLabel(settings, content, place)}
              onChange={(event) => onLabel(place, event.target.value)}
              className={INPUT}
            />
            {timed ? (
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  aria-label={t("date")}
                  value={date || eventDate}
                  onChange={(event) =>
                    onTime(place, {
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
                    onTime(place, { time: event.target.value })
                  }
                  className={INPUT}
                />
              </div>
            ) : null}
            {invalid ? (
              <p id={`${id}-error`} className={ERROR}>
                {t("timeMissing")}
              </p>
            ) : null}
          </div>
        );
      })}
    </FieldGroup>
  );
}
