import { useLocale, useTranslations } from "next-intl";
import { formatDay, formatRelative } from "@/lib/event";
import type { DashboardEvent } from "@/types/dashboard";

/**
 * When the event is — its day, then how far off — as a box's line: the
 * Overview's event box. A frozen one never takes place: when it was
 * planned for and when it was frozen, as the keepsake says it.
 */
export function EventWhen({
  event,
}: {
  event: Pick<DashboardEvent, "date" | "countdown" | "frozen" | "frozenOn">;
}) {
  const locale = useLocale();
  const t = useTranslations("Event");

  if (event.frozen) {
    return (
      <p className="body-text leading-[1.4]">
        {t("frozenFor", {
          date: formatDay(event.date, locale),
          frozenOn: formatDay(event.frozenOn ?? event.date, locale),
        })}
      </p>
    );
  }
  return (
    <p className="body-text leading-[1.4]">
      <span className="strong-text">{formatDay(event.date, locale)}</span>
      <span aria-hidden="true">{" · "}</span>
      {formatRelative(event.countdown, locale)}
    </p>
  );
}
