import {
  ACCESS_KEY,
  AGE_SUMMARY_KEY,
  AGES,
  DIET_KEY,
} from "@/components/dashboard/guest-list/labels";
import type {
  GuestWords,
  Translate,
} from "@/components/dashboard/guest-list/words";
import type {
  AccessNeed,
  DietNeed,
  GuestCounts,
  GuestQuestion,
  GuestTally,
  QuestionTally,
} from "@/types/guests";

export interface SummaryInput {
  tally: GuestTally;
  /** The form's questions, archived ones too: age, diet and accessibility show only while asked. */
  questions: GuestQuestion[];
  counts: GuestCounts;
  useList: boolean;
  /** Guests invited, from Event settings. */
  expected: number;
}

interface Line {
  key: string;
  label: string;
  count: number;
}

/** A question with its counted answers; no lines = nobody answered yet. */
export interface SummaryBlock {
  key: string;
  title: string;
  lines: Line[];
}

/** One of the host's own questions, or a suggested one without a block of its own. */
function questionLines(
  { question, answers, answered }: QuestionTally,
  t: Translate,
): Line[] {
  if (question.kind === "choice") {
    return question.options.map((option) => ({
      key: option.id,
      label: option.label,
      count: answers[option.id] ?? 0,
    }));
  }
  if (question.kind === "yesNo") {
    return [
      { key: "yes", label: t("summaryYes"), count: answers.yes ?? 0 },
      { key: "no", label: t("summaryNo"), count: answers.no ?? 0 },
    ];
  }
  return [{ key: "answered", label: t("summaryAnswered"), count: answered }];
}

/**
 * The numbers a host plans with, a block per question: what the Summary tab
 * and the exported file both show. Lines at 0 drop out, but for who is
 * coming, who isn't and the guests invited.
 */
export function summaryBlocks(
  { tally, questions, counts, useList, expected }: SummaryInput,
  t: Translate,
  words: GuestWords,
): SummaryBlock[] {
  const asked = (id: string) =>
    questions.some((question) => question.id === id && !question.archived);
  const counted = (lines: Line[]) => lines.filter((line) => line.count > 0);

  const blocks: SummaryBlock[] = [
    {
      key: "replies",
      title: t("summaryReplies"),
      lines: [
        { key: "going", label: t("statusGoing"), count: counts.going },
        { key: "notGoing", label: t("statusNotGoing"), count: counts.notGoing },
        ...(useList
          ? counted([
              {
                key: "waiting",
                label: t("categoryWaiting"),
                count: counts.waiting,
              },
            ])
          : []),
        { key: "expected", label: t("summaryExpected"), count: expected },
      ],
    },
  ];
  if (asked("age"))
    blocks.push({
      key: "age",
      title: t("ageLabel"),
      lines: counted(
        AGES.map((age) => ({
          key: age,
          label: t(AGE_SUMMARY_KEY[age]),
          count: tally.ages[age],
        })),
      ),
    });
  if (asked("diet"))
    blocks.push({
      key: "diet",
      title: t("dietLabel"),
      lines: counted(
        (Object.keys(DIET_KEY) as DietNeed[]).map((need) => ({
          key: need,
          label: t(DIET_KEY[need]),
          count: tally.diets[need],
        })),
      ),
    });
  if (asked("accessibility"))
    blocks.push({
      key: "accessibility",
      title: t("accessLabel"),
      lines: counted(
        (Object.keys(ACCESS_KEY) as AccessNeed[]).map((need) => ({
          key: need,
          label: t(ACCESS_KEY[need]),
          count: tally.access[need],
        })),
      ),
    });
  for (const entry of tally.questions) {
    if ("suggested" in entry.question && entry.question.archived) continue;
    blocks.push({
      key: entry.question.id,
      title: words.title(entry.question),
      lines: counted(questionLines(entry, t)),
    });
  }
  blocks.push({
    key: "messages",
    title: t("summaryMessagesTitle"),
    lines: counted([
      { key: "messages", label: t("summaryMessages"), count: tally.messages },
    ]),
  });
  return blocks;
}
