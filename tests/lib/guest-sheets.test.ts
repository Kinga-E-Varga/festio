import { createTranslator } from "next-intl";
import { expect, test } from "vitest";
import { guestSheets } from "@/components/dashboard/guest-list/guest-sheets";
import type { Sheet } from "@/lib/xlsx";
import type { NeedsAnswer } from "@/db/schemas/reply";
import { toDateTimeLocal } from "@/lib/event";
import { LANGUAGES, type Language } from "@/lib/language";
import type { EventGuests, GuestQuestion, GuestReply } from "@/types/guests";
import en from "../../messages/en.json";
import hu from "../../messages/hu.json";
import ro from "../../messages/ro.json";
import { MEAL, OLD, RIDE } from "../helpers/questions";

/* The guest data's Excel file: which sheets, rows and words it holds. */

const CATALOGS = { en, ro, hu };

const AGE: GuestQuestion = {
  id: "age",
  suggested: true,
  scope: "person",
  kind: "choice",
  label: "Vârstă",
  options: [
    { id: "adult", label: "Adult" },
    { id: "child", label: "Copil" },
  ],
  required: true,
  archived: false,
  answered: true,
};

/** Archived before anybody was asked it. */
const UNUSED = { ...OLD, id: "unused", label: "Unused" } as GuestQuestion;

const DIET: GuestQuestion = {
  id: "diet",
  suggested: true,
  scope: "person",
  required: true,
  archived: false,
  answered: true,
  kind: "needs",
  label: "Restricții alimentare",
  options: [
    { id: "vegan", label: "Vegan" },
    { id: "other", label: "Altele" },
  ],
};

function person(
  id: string,
  submissionId: string,
  sentAt: string,
  over: Partial<GuestReply>,
): GuestReply {
  return {
    id,
    submissionId,
    name: id,
    status: "going",
    note: null,
    repliedAt: toDateTimeLocal(new Date(sentAt)),
    differentPerson: false,
    ...over,
  };
}

const GUESTS: EventGuests = {
  list: ["Anna", "Dan", "Eva"].map((name) => ({ id: name, name, sent: false })),
  listVersion: 1,
  questions: [OLD, AGE, MEAL, UNUSED],
  replies: [
    person("a1", "A", "2029-01-10T12:00:00Z", {
      name: "Anna",
      note: "=1+1",
      answers: { age: "adult", meal: "o1" },
    }),
    person("a2", "A", "2029-01-10T12:00:00Z", {
      name: "Bob",
      note: "=1+1",
      answers: { age: "child", meal: null },
    }),
    person("b1", "B", "2029-01-10T23:30:00Z", {
      name: "Dan",
      status: "not_going",
    }),
    person("c1", "C", "2029-01-11T08:00:00Z", {
      name: "Anna",
      answers: { age: null, old: "yes please" },
    }),
  ],
};

function sheets(
  guests: EventGuests,
  useList = true,
  language: Language = "en",
): Sheet[] {
  const words = (namespace: "GuestList" | "Suggested" | "GuestExport") => {
    const t = createTranslator({
      locale: language,
      messages: CATALOGS[language],
      namespace,
    });
    return (key: string) => t(key as never);
  };
  return guestSheets({
    guests,
    useList,
    expected: 50,
    t: words("GuestList"),
    tSuggested: words("Suggested"),
    tExport: words("GuestExport"),
    locale: language,
    zone: "Europe/Bucharest",
  });
}

const rowsOf = (all: Sheet[], name: string) =>
  all.find((sheet) => sheet.name === name)?.rows;

test("one row per person, archived questions last, an unused one left out", () => {
  expect(rowsOf(sheets(GUESTS), "Replies")).toEqual([
    [
      "Name",
      "Status",
      "Replied with",
      "Date",
      "To sort out",
      "Message",
      "Age",
      "Meal",
      "Old",
    ],
    [
      "Anna",
      "Coming",
      "Bob",
      { date: "2029-01-10T14:00" },
      null,
      "=1+1",
      "Adult",
      "Fish",
      null,
    ],
    [
      "Bob",
      "Coming",
      "Anna",
      { date: "2029-01-10T14:00" },
      "Unknown",
      null,
      "Child",
      "No answer",
      null,
    ],
    [
      "Dan",
      "Not coming",
      null,
      { date: "2029-01-11T01:30" },
      null,
      null,
      null,
      null,
      null,
    ],
    [
      "Anna",
      "Coming",
      null,
      { date: "2029-01-11T10:00" },
      "Duplicate",
      null,
      "No answer",
      null,
      "yes please",
    ],
  ]);
});

test("the summary counts what the Summary tab shows", () => {
  expect(rowsOf(sheets(GUESTS), "Summary")?.slice(0, 9)).toEqual([
    ["Replies"],
    ["Coming", 3],
    ["Not coming", 1],
    ["No reply yet", 1],
    ["Guests invited", 50],
    [],
    ["Age"],
    ["Adults", 1],
    ["Children", 1],
  ]);
});

test("the summary's other blocks: own questions, needs and messages", () => {
  const yes = { ride: true, diet: { needs: ["vegan"] } };
  const rows = rowsOf(
    sheets({
      ...GUESTS,
      questions: [DIET, RIDE],
      /* Anna and Bob in one reply with a message, then Anna alone; Dan isn't coming. */
      replies: GUESTS.replies.map((reply) =>
        reply.status === "going" ? { ...reply, answers: yes } : reply,
      ),
    }),
    "Summary",
  );
  expect(rows?.slice(6)).toEqual([
    ["Dietary needs"],
    ["Vegan", 3],
    [],
    /* Asked once per reply: two replies are coming, not three people. */
    ["Ride?"],
    ["Yes", 2],
    [],
    ["Messages"],
    ["Guests who left a message", 1],
  ]);
});

test("headings are bold; the lists' heading row stays in view", () => {
  const [summary, replies, waiting] = sheets(GUESTS);
  expect(summary.bold.map((at) => summary.rows[at][0])).toEqual([
    "Replies",
    "Age",
    /* The questions in their own order, as on the Summary tab. */
    "Old",
    "Meal",
    "Unused",
    "Messages",
  ]);
  expect(summary.sticky).toBe(false);
  for (const sheet of [replies, waiting])
    expect(sheet).toMatchObject({ bold: [0], sticky: true });
});

test("a question nobody answered says so in the summary", () => {
  const rows = rowsOf(sheets({ ...GUESTS, replies: [] }), "Summary") ?? [];
  const age = rows.findIndex((row) => row[0] === "Age");
  expect(rows[age + 1]).toEqual(["No answers yet"]);
});

test("who hasn't replied yet", () => {
  expect(rowsOf(sheets(GUESTS), "No reply yet")).toEqual([["Name"], ["Eva"]]);
});

test("list off: no third sheet, nobody Unknown, no count of who hasn't replied", () => {
  const off = sheets(GUESTS, false);
  expect(off.map((sheet) => sheet.name)).toEqual(["Summary", "Replies"]);
  expect(off[1].rows.map((row) => row[4])).toEqual([
    "To sort out",
    null,
    null,
    null,
    "Duplicate",
  ]);
  expect(off[0].rows.map((row) => row[0])).not.toContain("No reply yet");
});

test("dietary needs are named, Other in the guest's own words, no needs as None", () => {
  const diet = (answer: NeedsAnswer) =>
    rowsOf(
      sheets({
        ...GUESTS,
        questions: [DIET],
        replies: [{ ...GUESTS.replies[2], answers: { diet: answer } }],
      }),
      "Replies",
    )?.[1][6];
  expect(diet({ needs: ["vegan", "other"], other: "no onions" })).toBe(
    "Vegan and no onions",
  );
  expect(diet({ needs: [] })).toBe("None");
});

test("sheet names fit Excel in every language", () => {
  for (const language of LANGUAGES) {
    const names = sheets(GUESTS, true, language).map((sheet) => sheet.name);
    expect(new Set(names).size).toBe(3);
    for (const name of names) {
      expect(name.length).toBeLessThanOrEqual(31);
      expect(name).not.toMatch(/[[\]:*?/\\]/);
    }
  }
});
