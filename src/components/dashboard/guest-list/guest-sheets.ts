import { STATUS_KEY } from "@/components/dashboard/guest-list/labels";
import { summaryBlocks } from "@/components/dashboard/guest-list/summary-blocks";
import {
  guestWords,
  type GuestWords,
  type Translate,
} from "@/components/dashboard/guest-list/words";
import { buildRows, countRows, replyTags, tallyGuests } from "@/lib/guests";
import type {
  AttentionTag,
  EventGuests,
  GuestQuestion,
  GuestReply,
  GuestRow,
} from "@/types/guests";
import type { Cell, Sheet } from "@/lib/xlsx";

/*
 * The guest data as the sheets of the exported Excel file (`toXlsx` writes
 * it). No React or Firebase.
 */

export interface GuestSheetsInput {
  guests: EventGuests;
  /** The event's guest list is on. */
  useList: boolean;
  expected: number;
  /** `GuestList`, `Suggested` and `GuestExport`, in the host's language. */
  t: Translate;
  tSuggested: Translate;
  tExport: Translate;
  locale: string;
  /** The time zone replies' times are written in. */
  zone: string;
}

type ReplyRow = Extract<GuestRow, { kind: "reply" }>;

const TAG_KEY = {
  unknown: "unknownTag",
  duplicate: "duplicateTag",
} as const satisfies Record<AttentionTag, string>;

const NAME_WIDTH = 26;

/** The moment `at` on `zone`'s clock. */
function clockIn(zone: string, at: Date): string {
  /* Swedish writes a date and time the ISO way. */
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: zone,
    dateStyle: "short",
    timeStyle: "short",
  })
    .format(at)
    .replace(" ", "T");
}

function summarySheet(
  input: GuestSheetsInput,
  rows: GuestRow[],
  words: GuestWords,
): Sheet {
  const { guests, useList, expected, t } = input;
  const blocks = summaryBlocks(
    {
      tally: tallyGuests(rows, guests.questions),
      questions: guests.questions,
      counts: countRows(rows),
      useList,
      expected,
    },
    t,
    words,
  );
  const cells: Cell[][] = [];
  const bold: number[] = [];
  for (const block of blocks) {
    if (cells.length > 0) cells.push([]);
    bold.push(cells.length);
    cells.push([block.title]);
    if (block.lines.length === 0) cells.push([t("summaryEmpty")]);
    for (const line of block.lines) cells.push([line.label, line.count]);
  }
  return {
    name: t("sectionSummary"),
    widths: [44, 10],
    bold,
    sticky: false,
    rows: cells,
  };
}

/** The questions with a column: those asked now, then archived ones somebody was asked. */
function columnQuestions({ questions, replies }: EventGuests): GuestQuestion[] {
  const asked = new Set(
    replies.flatMap((reply) => Object.keys(reply.answers ?? {})),
  );
  return [
    ...questions.filter((question) => !question.archived),
    ...questions.filter(
      (question) => question.archived && asked.has(question.id),
    ),
  ];
}

function repliesSheet(
  input: GuestSheetsInput,
  rows: GuestRow[],
  words: GuestWords,
): Sheet {
  const { guests, t, tExport, locale, zone } = input;
  const questions = columnQuestions(guests);
  const parties = new Map<string, GuestReply[]>();
  for (const reply of guests.replies) {
    const party = parties.get(reply.submissionId);
    if (party) party.push(reply);
    else parties.set(reply.submissionId, [reply]);
  }

  function personRow(row: ReplyRow): Cell[] {
    const { reply } = row;
    const party = parties.get(reply.submissionId) ?? [reply];
    const others = party.filter((one) => one !== reply).map((one) => one.name);
    const [tag] = replyTags([row]);
    return [
      reply.name,
      t(STATUS_KEY[reply.status]),
      new Intl.ListFormat(locale).format(others) || null,
      /* A local date-time of this same machine's (`toDateTimeLocal`): back to the moment it was. */
      { date: clockIn(zone, new Date(reply.repliedAt)) },
      tag ? t(TAG_KEY[tag]) : null,
      /* Everyone in a reply carries its message: once is enough. */
      party[0] === reply ? reply.note || null : null,
      ...questions.map((question) => {
        const value = reply.answers?.[question.id];
        return value === undefined
          ? null
          : words.answer(question, value, tExport("noAnswer"));
      }),
    ];
  }

  return {
    name: t("summaryReplies"),
    widths: [NAME_WIDTH, 14, 30, 18, 14, 40, ...questions.map(() => 24)],
    bold: [0],
    sticky: true,
    rows: [
      [
        t("name"),
        t("status"),
        tExport("repliedWith"),
        tExport("date"),
        tExport("tag"),
        t("messageLabel"),
        ...questions.map(words.title),
      ],
      ...rows.flatMap((row) => (row.kind === "reply" ? [personRow(row)] : [])),
    ],
  };
}

/** The summary, every reply and, with the guest list on, who hasn't replied yet. */
export function guestSheets(input: GuestSheetsInput): Sheet[] {
  const { guests, useList, t, tSuggested, locale } = input;
  const words = guestWords(t, tSuggested, locale);
  const rows = buildRows(guests, useList);
  const sheets = [
    summarySheet(input, rows, words),
    repliesSheet(input, rows, words),
  ];
  if (!useList) return sheets;
  return [
    ...sheets,
    {
      name: t("categoryWaiting"),
      widths: [NAME_WIDTH],
      bold: [0],
      sticky: true,
      rows: [
        [t("name")],
        ...rows.flatMap((row) =>
          row.kind === "waiting" ? [[row.listName.name]] : [],
        ),
      ],
    },
  ];
}
