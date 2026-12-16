import { useLocale, useTranslations } from "next-intl";
import { Banner } from "@/components/dashboard/Banner";
import { BoxHead } from "@/components/dashboard/BoxHead";
import { RepliesList } from "@/components/dashboard/RepliesList";
import { RepliesSummary } from "@/components/dashboard/RepliesSummary";
import {
  AGE_SUMMARY_KEY,
  AGES,
  ACCESS_KEY,
  DIET_KEY,
} from "@/components/dashboard/guest-list/labels";
import { LINK_TEXT, PAGE_BOX } from "@/components/dashboard/styles";
import { Link } from "@/i18n/navigation";
import { GUEST_DATA_RETENTION_DAYS } from "@/lib/config";
import { repliesView, type RepliesView } from "@/lib/event-history";
import {
  eventPath,
  formatDay,
  formatEventDate,
  repliesPaused,
  replyClose,
  replyWindow,
} from "@/lib/event";
import type { Language } from "@/lib/language";
import type { DashboardEvent, RsvpActivity } from "@/types/dashboard";
import type { AccessNeed, DietNeed } from "@/types/guests";

/** The suggested questions past age, diet and accessibility that get a line here, in order. */
const LINED = ["transport", "accommodation"] as const;

/** Why the guest data went: the host's delete, or Festio's after the event or after the freeze. */
function deletedWhy(
  view: Extract<RepliesView, { kind: "deleted" }>,
): "deletedWhy.host" | "deletedWhy.festio" | "deletedWhy.festioFreeze" {
  if (view.deletion?.by === "host") return "deletedWhy.host";
  return view.festioReason === "freeze"
    ? "deletedWhy.festioFreeze"
    : "deletedWhy.festio";
}

/**
 * How the replies stand, then who is coming, by age, diet and access
 * needs, and how many replies need transport or a place to stay, a line
 * each, and whether the form still takes replies, then this event's
 * latest replies under them; the guest page's Summary and its list one
 * link away.
 */
export function RepliesBox({
  event,
  latest,
}: {
  event: DashboardEvent;
  /** Its latest replies; the side panel and the guest list hold the rest. */
  latest: RsvpActivity[];
}) {
  const t = useTranslations("Event");
  const tGuests = useTranslations("GuestList");
  const tTop = useTranslations("TopBar");
  const locale = useLocale() as Language;
  const view = repliesView(event);

  /* Its guest data deleted: who and when, and the totals it kept. */
  if (view.kind === "deleted") {
    return (
      <section className={PAGE_BOX}>
        <BoxHead title={tGuests("summaryReplies")} />
        {/* Nothing left to act on: the info colours. */}
        <Banner
          tone="info"
          icon="info"
          title={
            view.deletion
              ? t(`deletedBy.${view.deletion.by}`, {
                  date: formatDay(view.deletion.on, locale),
                })
              : undefined
          }
        >
          {/* What went and why: the host's own delete, or Festio's on schedule, as the Terms say. */}
          {t.rich(deletedWhy(view), {
            days: GUEST_DATA_RETENTION_DAYS,
            link: (chunks) => (
              <Link
                href="/legal/terms"
                target="_blank"
                rel="noopener"
                className="underline underline-offset-[3px]"
              >
                {chunks}
              </Link>
            ),
          })}
          {` ${t("keptTotals")}`}
        </Banner>
        <RepliesSummary
          event={{ ...event, rsvp: view.totals }}
          className="mt-5"
        />
      </section>
    );
  }

  /* Frozen or over, and nobody replied: one line, no empty parts. */
  if (view.kind === "nobody") {
    return (
      <section className={PAGE_BOX}>
        <BoxHead title={tGuests("summaryReplies")} />
        <p className="meta-text">{t("nobodyReplied")}</p>
      </section>
    );
  }
  /* A suggested question the host switched off drops out of the box, its answers still stored. */
  const active = new Set<string>(
    event.questions.flatMap((question) =>
      "suggested" in question && !question.archived ? [question.id] : [],
    ),
  );
  /* Each age group and need with anyone in it, a line each, no heading; a line left out with none. */
  const facts = [
    {
      key: "age",
      parts: AGES.map((age) => ({
        key: age,
        label: tGuests(AGE_SUMMARY_KEY[age]),
        count: event.summary.ages[age],
      })),
    },
    {
      key: "diet",
      parts: (Object.keys(DIET_KEY) as DietNeed[]).map((need) => ({
        key: need,
        label: tGuests(DIET_KEY[need]),
        count: event.summary.diets[need],
      })),
    },
    {
      key: "accessibility",
      parts: (Object.keys(ACCESS_KEY) as AccessNeed[]).map((need) => ({
        key: need,
        label: tGuests(ACCESS_KEY[need]),
        count: event.summary.access[need],
      })),
    },
    ...LINED.map((id) => ({
      key: id,
      parts: [
        {
          key: id,
          label: t(`suggestedLine.${id}`),
          count: event.summary.suggested[id],
        },
      ],
    })),
  ]
    .filter((fact) => active.has(fact.key))
    .map((fact) => ({
      ...fact,
      parts: fact.parts.filter((part) => part.count > 0),
    }))
    .filter((fact) => fact.parts.length > 0);
  const closes = formatEventDate(replyClose(event), locale);
  const form = repliesPaused(event)
    ? t("formPaused")
    : replyWindow(event) === "closed"
      ? t("formClosed", { date: closes })
      : t("formOpen", { date: closes });

  return (
    <section className={PAGE_BOX}>
      <BoxHead title={tGuests("summaryReplies")} />
      {/* The numbers, then the latest replies under them, past a rule. */}
      <RepliesSummary event={event} />

      <div className="mt-5 flex flex-col gap-1.5 border-t border-neutral-200 pt-4 meta-text leading-[1.5]">
        {facts.length > 0 ? (
          <div className="flex flex-col gap-1.5">
            {facts.map((fact) => (
              <p key={fact.key}>
                {fact.parts.map((part, index) => (
                  <span key={part.key}>
                    {index > 0 ? " · " : null}
                    {part.label}{" "}
                    <b className="strong-text tabular-nums">{part.count}</b>
                  </span>
                ))}
              </p>
            ))}
          </div>
        ) : (
          <p className="muted-text">{tGuests("summaryEmpty")}</p>
        )}
        <p>{form}</p>
      </div>
      <Link
        href={`${eventPath(event.id, "guests")}?view=summary`}
        className={`mt-4 inline-block ${LINK_TEXT}`}
      >
        {t("fullSummary")}
      </Link>

      <div className="mt-5 border-t border-neutral-200 pt-4">
        {/* Named for screen readers; each row says what it is. */}
        <h3 className="sr-only">{tTop("replies")}</h3>
        <RepliesList entries={latest} single />
      </div>

      <Link
        href={eventPath(event.id, "guests")}
        className={`mt-4 inline-block ${LINK_TEXT}`}
      >
        {t("seeGuestList")}
      </Link>
    </section>
  );
}
