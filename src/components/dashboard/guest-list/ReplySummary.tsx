"use client";

import { useTranslations } from "next-intl";
import {
  summaryBlocks,
  type SummaryBlock,
  type SummaryInput,
} from "@/components/dashboard/guest-list/summary-blocks";
import { useQuestionWords } from "@/components/dashboard/guest-list/useQuestionWords";
import { LINK_TEXT, PAGE_BOX } from "@/components/dashboard/styles";
import { Link } from "@/i18n/navigation";
import { eventPath } from "@/lib/event";

interface ReplySummaryProps extends SummaryInput {
  eventId: string;
}

/** Three columns wide, two in between, one on a phone. */
const GRID =
  "grid gap-x-10 gap-y-8 @min-[560px]:grid-cols-2 @min-[860px]:grid-cols-3";

/** The numbers a host plans with (`summaryBlocks`), one small table per question. */
export function ReplySummary({ eventId, ...input }: ReplySummaryProps) {
  const t = useTranslations("GuestList");
  const words = useQuestionWords();

  return (
    /* The sheet, edged like the event cards. */
    <div className={PAGE_BOX}>
      <div className={GRID}>
        {summaryBlocks(input, t, words).map((block) => (
          <Block key={block.key} block={block} eventId={eventId} />
        ))}
      </div>
    </div>
  );
}

/** A title, then label-and-number rows. Guests invited is set in Event settings: its row has the way there. */
function Block({ block, eventId }: { block: SummaryBlock; eventId: string }) {
  const t = useTranslations("GuestList");

  return (
    <section className="min-w-0">
      <h3 className="rounded-t-ui bg-neutral-200 px-3 py-1.5 name-text">
        {block.title}
      </h3>
      {block.lines.length > 0 ? (
        <dl>
          {block.lines.map((line) => (
            <div
              key={line.key}
              className="flex items-baseline justify-between gap-4 border-b border-neutral-200 px-3 py-2 row-text"
            >
              <dt className="min-w-0">
                {line.label}
                {block.key === "replies" && line.key === "expected" ? (
                  <>
                    {" "}
                    <Link
                      href={`${eventPath(eventId, "details")}#guests`}
                      className={`ml-1 ${LINK_TEXT}`}
                    >
                      {t("summaryChange")}
                    </Link>
                  </>
                ) : null}
              </dt>
              <dd className="font-medium text-neutral-950 tabular-nums">
                {line.count}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="border-b border-neutral-200 px-3 py-2 row-text">
          {t("summaryEmpty")}
        </p>
      )}
    </section>
  );
}
